import { DocumentNode } from 'graphql';
import { ColDef } from 'ag-grid-community';
import { Apollo } from 'apollo-angular';
import { map } from 'rxjs';
import { GridPage, GridPageFetcher, GridPageRequest } from '../../../shared/query/query-grid/query-grid';

/**
 * 一個模組的 GraphQL 分頁列表查詢設定，`QuerySuper` 與 `ListDialogBase` 共用。
 *
 * `query` 須接受 `$page: Int!`、`$size: Int!`、`$sort: ListSort`，並回傳 `{ items, total }`；
 * 其餘篩選參數（如 `$keyword`）由呼叫端以 `args` 帶入。
 */
export interface GraphQlListConfig {
  query: DocumentNode;
  /** 查詢結果中列表欄位的名稱，例：`pets` */
  field: string;
  /** 可排序的表格欄位（colId，即後端欄位路徑，例：`member.name`），須與後端 `@Sortable` 一致；沒列出的欄位不可排序 */
  sortable: readonly string[];
}

/** 依查詢設定與篩選參數建立表格的取資料函式；每次換頁、排序都向後端要最新資料（`network-only`） */
export function graphQlPageFetcher<T>(
  apollo: Apollo,
  config: GraphQlListConfig,
  args: Record<string, unknown>,
): GridPageFetcher<T> {
  return (request: GridPageRequest) =>
    apollo
      .query<Record<string, GridPage<T>>>({
        query: config.query,
        variables: { ...args, page: request.page, size: request.size, sort: toSort(request, config) },
        fetchPolicy: 'network-only',
      })
      .pipe(map((result) => result.data?.[config.field] ?? { items: [], total: 0 }));
}

function toSort(request: GridPageRequest, config: GraphQlListConfig) {
  if (!request.sort || !config.sortable.includes(request.sort.colId)) return null;
  return { field: request.sort.colId, direction: request.sort.direction === 'desc' ? 'DESC' : 'ASC' };
}

/** 不在 `sortable` 的欄位設為不可排序，表格不會顯示後端無法執行的排序 */
export function serverSortableColDefs<T>(colDefs: ColDef<T>[], sortable: readonly string[]): ColDef<T>[] {
  return colDefs.map((col) => {
    const id = col.colId ?? col.field;
    return id && sortable.includes(id) ? col : { ...col, sortable: false };
  });
}
