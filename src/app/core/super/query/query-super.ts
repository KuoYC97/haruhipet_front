import { Directive, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { ColDef } from 'ag-grid-community';
import { TabService, TabItem } from '../../services/tab/tab.service';
import { GraphQlListConfig, graphQlPageFetcher, serverSortableColDefs } from '../../services/graphql/graphql-page';
import { GridPageFetcher } from '../../../shared/query/query-grid/query-grid';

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

  /** 依目前的查詢條件重新取得表格資料（按搜尋時呼叫） */
  fetchGridData() {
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
    this.fetchGridData();
  }
}
