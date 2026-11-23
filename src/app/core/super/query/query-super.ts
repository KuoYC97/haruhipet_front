import { Directive, OnInit, WritableSignal, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { ColDef } from 'ag-grid-community';
import { TabService, TabItem } from '../../services/tab/tab.service';
import { GraphQlListConfig, graphQlPageFetcher, serverSortableColDefs } from '../../services/graphql/graphql-page';
import { GridPageFetcher } from '../../../shared/query/query-grid/query-grid';

type FilterSignal = WritableSignal<string> | WritableSignal<boolean>;

/** signal 目前值為字串（型別不符的保存值會被忽略，如欄位型別改過） */
function isStringSignal(sig: FilterSignal): sig is WritableSignal<string> {
  return typeof sig() === 'string';
}

function isBooleanSignal(sig: FilterSignal): sig is WritableSignal<boolean> {
  return typeof sig() === 'boolean';
}

/**
 * 查詢頁面基礎抽象類別 (QuerySuper)
 *
 * 以 GraphQL 後端分頁取資料：搜尋、篩選、排序、分頁都由後端處理，表格用 `[pageFetcher]` 模式。
 * 子類別提供 `listConfig`（查詢、列表欄位名、排序欄位對照）與 `searchArgs()`（目前的篩選條件）。
 * 按搜尋（`fetchGridData()`）時以當下的篩選條件建立新的取資料函式，表格隨之從第 1 頁重新載入；
 * 之後換頁、排序沿用同一組篩選條件，搜尋框改了但沒按搜尋不會生效。
 *
 * 另負責：
 * 1. 路由狀態解析 (`basePath`, `url`)
 * 2. 分頁狀態管理 (`currentTab`)
 * 3. 點擊新增按鈕時開啟「新增」分頁並導向 (`onAdd`)
 * 4. 雙擊表格資料行時開啟「編輯/檢視」分頁並導向 (`onRowDoubleClicked`)；分頁標題取 `titleField`（預設 `name`）
 *
 * @example
 * ```typescript
 * export class PetQueryComponent extends QuerySuper<PetEntity> {
 *   protected listConfig = graphQlList({ field: 'pets', fields: 'pk name', sortable: ['name'] });
 *   keyword = signal('');
 *   colDefs: ColDef<PetEntity>[] = [{ field: 'name', headerName: '毛孩名稱' }];
 *   protected searchArgs() {
 *     return { keyword: this.keyword().trim() || null };
 *   }
 * }
 * ```
 *
 * ```html
 * <app-query-grid [pageFetcher]="pageFetcher()" [colDefs]="gridColDefs" (rowDoubleClicked)="onRowDoubleClicked($event)" />
 * ```
 */
@Directive()
export abstract class QuerySuper<T extends { pk?: string }> implements OnInit {
  protected tabService = inject(TabService);
  protected router = inject(Router);
  protected activatedRoute = inject(ActivatedRoute);
  protected apollo = inject(Apollo);

  url = computed(() => this.router.url.split('?')[0]);
  basePath = computed(() => this.url().split('/')[1]);

  protected titleField: keyof T = 'name' as keyof T;

  abstract colDefs: ColDef[];

  protected abstract listConfig: GraphQlListConfig;

  pageFetcher = signal<GridPageFetcher<T> | undefined>(undefined);

  private sortableColDefs?: ColDef[];

  /** 交給表格的欄位定義：不在 `listConfig.sortable` 的欄位不可排序。只算一次，表格不會因參照改變而重建欄位 */
  get gridColDefs(): ColDef[] {
    this.sortableColDefs ??= serverSortableColDefs(this.colDefs, this.listConfig.sortable);
    return this.sortableColDefs;
  }

  /** 目前的篩選條件，作為查詢參數（不含 page、size、sort） */
  protected abstract searchArgs(): Record<string, unknown>;

  /**
   * 登記要跨頁籤保存的篩選條件（key 為保存名稱）。切到編輯頁籤再回來，查詢頁元件會重建，
   * 登記過的 signal 會還原成離開前最後一次查詢的值（只保存按搜尋當下的值，輸入了但未搜尋的不保存）。沒有篩選條件的頁面不用覆寫。
   */
  protected filterSignals(): Record<string, FilterSignal> {
    return {};
  }

  private saveFilters() {
    const tab = this.currentTab;
    const entries = Object.entries(this.filterSignals());
    if (!tab || entries.length === 0) return;
    this.tabService.updateTab(tab.path, { backupdata: Object.fromEntries(entries.map(([k, sig]) => [k, sig()])) });
  }

  private restoreFilters() {
    const saved = this.currentTab?.backupdata;
    if (typeof saved !== 'object' || saved === null) return;
    for (const [key, sig] of Object.entries(this.filterSignals())) {
      const value: unknown = Reflect.get(saved, key);
      if (typeof value === 'string' && isStringSignal(sig)) sig.set(value);
      else if (typeof value === 'boolean' && isBooleanSignal(sig)) sig.set(value);
    }
  }

  /** 依目前的查詢條件重新取得表格資料（按搜尋時呼叫） */
  fetchGridData() {
    this.saveFilters();
    this.pageFetcher.set(graphQlPageFetcher<T>(this.apollo, this.listConfig, this.searchArgs()));
  }

  get currentTab(): TabItem | undefined {
    const currentPath = this.router.url.split('?')[0];
    return this.tabService.openedTabs().find((item) => item.path === currentPath);
  }

  onAdd() {
    const title = this.currentTab?.label.split('(')[0];

    this.tabService.addTab({
      label: `${title}(新增)`,
      icon: 'edit_note',
      path: `/${this.basePath()}/add`,
      queryParams: { mode: 'a' },
      time: Date.now(),
      type: 'edit',
    });

    this.router.navigate(['../', 'add'], {
      relativeTo: this.activatedRoute,
      queryParams: { mode: 'a' },
    });
  }

  onRowDoubleClicked(data: T) {
    if (!data.pk) return;

    const title = this.currentTab?.label.split('(')[0];

    this.tabService.addTab({
      label: `${title}(${data[this.titleField]})`,
      icon: 'edit_note',
      path: `/${this.basePath()}/${data.pk}`,
      queryParams: { mode: 'b' },
      time: Date.now(),
      type: 'edit',
    });

    this.router.navigate(['../', data.pk], {
      relativeTo: this.activatedRoute,
      queryParams: { mode: 'b' },
    });
  }

  ngOnInit() {
    this.restoreFilters();
    this.fetchGridData();
  }
}
