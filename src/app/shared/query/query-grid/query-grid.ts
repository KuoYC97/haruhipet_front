import { Component, computed, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { AgGridAngular } from 'ag-grid-angular';
import {
  ColDef,
  IDatasource,
  IGetRowsParams,
  RowClickedEvent,
  RowDoubleClickedEvent,
  Theme,
  themeQuartz,
} from 'ag-grid-community';
import { Observable } from 'rxjs';

/** 伺服器端分頁：表格要求的一段資料。`page` 從 0 起算，`sort` 為 null 代表未排序 */
export interface GridPageRequest {
  page: number;
  size: number;
  sort: { colId: string; direction: 'asc' | 'desc' } | null;
}

/** 伺服器端分頁：一段資料與符合條件的總筆數 */
export interface GridPage<T> {
  items: T[];
  total: number;
}

/** 伺服器端分頁的取資料函式。傳入新的函式（不同的參照）會讓表格清空並從第 1 頁重新載入 */
export type GridPageFetcher<T> = (request: GridPageRequest) => Observable<GridPage<T>>;

/** 每頁筆數選單 */
export const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

/**
 * 伺服器端分頁每次向後端要的筆數；表格的每頁筆數由這段資料切出。
 * 不可超過後端每頁筆數上限（`PetSvc.MAX_PAGE_SIZE`，契約見後端 repo `docs/contracts/api-conventions.md` §5），由 spec 鎖住。
 */
export const GRID_BLOCK_SIZE = 100;

/**
 * 查詢表格展示元件 (Query Grid Component)
 *
 * 負責包裝 AG Grid 的查詢展示表格，封裝了分頁大小、樣式佈局與單選事件。
 * 支援傳入 `rowData` (資料列) 與 `colDefs` (欄位定義)，並在行點擊與雙擊時發送 output 事件。
 *
 * 兩種模式：
 * - **前端分頁**（預設）：傳 `[rowData]`，一次給全部資料，表格自己排序、分頁。
 * - **伺服器端分頁**：傳 `[pageFetcher]`（AG Grid Infinite Row Model）。表格換頁、排序時呼叫它向後端要資料，
 *   排序與分頁都由後端處理，只支援單欄排序。要依新條件重新查詢時，傳入新的函式即可。此模式忽略 `[rowData]`；
 *   取資料失敗時表格顯示為空。
 *
 * 泛型 `TData` 為資料列型別，由 `[rowData]` 綁定自動推導，`(rowClicked)` / `(rowDoubleClicked)`
 * 的 `$event` 即為該型別（不是 AG Grid 的事件物件）。沒有資料的列（如群組列）不會發事件。
 *
 * @example
 * ```html
 * <!-- 查詢頁面表格用法；$event 型別為 MemberEntity -->
 * <app-query-grid
 *   [rowData]="memberList()"
 *   [colDefs]="gridColumnDefs"
 *   (rowClicked)="onSelectMember($event)"
 *   (rowDoubleClicked)="onEditMember($event)">
 * </app-query-grid>
 * ```
 *
 * ```typescript
 * // 欄位定義範例
 * memberList = signal<MemberEntity[]>([]);
 * gridColumnDefs: ColDef<MemberEntity>[] = [
 *   { headerName: 'ID', field: 'pk', width: 80 },
 *   { headerName: '會員姓名', field: 'name', flex: 1 }
 * ];
 * onSelectMember(member: MemberEntity) { ... }
 * ```
 *
 * ```html
 * <!-- 放在頁籤內：去掉表格外框，與 app-edit-grid 樣式一致 -->
 * <app-query-grid [embedded]="true" [pageFetcher]="orderFetcher()" [colDefs]="orderColDefs" />
 * ```
 *
 * ```html
 * <!-- 伺服器端分頁用法（QuerySuper 的 pageFetcher） -->
 * <app-query-grid [pageFetcher]="pageFetcher()" [colDefs]="colDefs" (rowDoubleClicked)="onRowDoubleClicked($event)" />
 * ```
 *
 * ```typescript
 * pageFetcher = signal<GridPageFetcher<PetEntity>>((req) => this.queryPets(req.page, req.size, req.sort));
 * ```
 */
@Component({
  selector: 'app-query-grid',
  standalone: true,
  imports: [MatIconModule, AgGridAngular],
  template: `
    @if (datasource(); as source) {
      <ag-grid-angular
        style="height: 100%;"
        [theme]="theme()"
        [rowModelType]="'infinite'"
        [datasource]="source"
        [cacheBlockSize]="blockSize"
        [suppressMultiSort]="true"
        [columnDefs]="colDefs()"
        [defaultColDef]="defaultColDef"
        [rowSelection]="'single'"
        [suppressMovableColumns]="true"
        [rowHeight]="rowHeight()"
        [headerHeight]="headerHeight()"
        (rowClicked)="onRowClicked($event)"
        (rowDoubleClicked)="onRowDoubleClicked($event)"
        [pagination]="true"
        [paginationPageSize]="20"
        [paginationPageSizeSelector]="pageSizeOptions"
      />
    } @else {
      <ag-grid-angular
        style="height: 100%;"
        [theme]="theme()"
        [rowData]="rowData()"
        [columnDefs]="colDefs()"
        [defaultColDef]="defaultColDef"
        [rowSelection]="'single'"
        [suppressMovableColumns]="true"
        [rowHeight]="rowHeight()"
        [headerHeight]="headerHeight()"
        (rowClicked)="onRowClicked($event)"
        (rowDoubleClicked)="onRowDoubleClicked($event)"
        [pagination]="true"
        [paginationPageSize]="20"
        [paginationPageSizeSelector]="pageSizeOptions"
      />
    }
  `,
  styles: [
    `
      :host {
        display: block;
        height: 100%;
      }

      :host ::ng-deep .ag-paging-row-summary-panel {
        display: none !important;
      }
    `,
  ],
})
export class QueryGridComponent<TData = unknown> {
  rowData = input<TData[]>([]);
  colDefs = input<ColDef<TData>[]>([]);
  /** 有值時改用伺服器端分頁，見上方說明 */
  pageFetcher = input<GridPageFetcher<TData>>();
  rowHeight = input<number>();
  headerHeight = input<number>();
  /** 放在外框已有邊框的容器內（如 `k-tabgroup` 頁籤）時設為 true：去掉表格外框與圓角，配色同 `app-edit-grid` */
  embedded = input(false);

  theme = computed<Theme>(() => (this.embedded() ? embeddedTheme : myTheme));

  rowClicked = output<TData>();
  rowDoubleClicked = output<TData>();

  onRowClicked(event: RowClickedEvent<TData>) {
    if (event.data === undefined) return;
    this.rowClicked.emit(event.data);
  }

  onRowDoubleClicked(event: RowDoubleClickedEvent<TData>) {
    if (event.data === undefined) return;
    this.rowDoubleClicked.emit(event.data);
  }

  readonly blockSize = GRID_BLOCK_SIZE;
  readonly pageSizeOptions = PAGE_SIZE_OPTIONS;

  /** 把 pageFetcher 包成 AG Grid 的 datasource；pageFetcher 換成新的函式時 datasource 也換新，表格重新載入 */
  datasource = computed<IDatasource | undefined>(() => {
    const fetcher = this.pageFetcher();
    if (!fetcher) return undefined;
    return {
      getRows: (params: IGetRowsParams) => {
        const size = params.endRow - params.startRow;
        const sortModel = params.sortModel[0];
        fetcher({
          page: Math.floor(params.startRow / size),
          size,
          sort: sortModel ? { colId: sortModel.colId, direction: sortModel.sort } : null,
        }).subscribe({
          next: (result) => params.successCallback(result.items, result.total),
          // 錯誤提示已由 ApiService 顯示；以空結果結束這次載入，表格不停在載入中，重新搜尋即可再查
          error: (err) => {
            console.error('Grid page error:', err);
            params.successCallback([], 0);
          },
        });
      },
    };
  });

  defaultColDef: ColDef<TData> = {
    flex: 1,
    sortable: true,
  };
}

const myTheme = themeQuartz.withParams({
  accentColor: '#1e293b',
  headerBackgroundColor: '#cbd5e1',
  oddRowBackgroundColor: '#f1f5f9',
  selectedRowBackgroundColor: '#bae6fd',
  rowHoverColor: 'rgba(3, 105, 161, 0.05)',
  rangeSelectionBorderColor: 'transparent',
  focusShadow: 'none',
  borderColor: '#94a3b8',
});

/** 與 `app-edit-grid` 相同的配色，外框交給外層容器 */
const embeddedTheme = themeQuartz.withParams({
  headerHeight: 42,
  headerBackgroundColor: '#e2e8f0',
  oddRowBackgroundColor: '#f8fafc',
  selectedRowBackgroundColor: '#bae6fd',
  rowHoverColor: 'rgba(3, 105, 161, 0.05)',
  rangeSelectionBorderColor: 'transparent',
  focusShadow: 'none',
  borderColor: '#94a3b8',
  wrapperBorder: false,
  wrapperBorderRadius: 0,
});
