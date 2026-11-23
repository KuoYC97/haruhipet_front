import { DocumentNode } from 'graphql';
import { ColDef } from 'ag-grid-community';
import { Apollo, gql } from 'apollo-angular';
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

/** `graphQlList` 的輸入：只寫各模組不同的部分，查詢骨架（分頁、排序、`total`／`items`）由工廠補上 */
export interface GraphQlListDef {
  /** 後端列表查詢的名稱，同時是結果中列表欄位的名稱，例：`admins` */
  field: string;
  /** `items` 內要取的欄位（GraphQL 選取內容，可含巢狀），例：`pk name member { pk name }` */
  fields: string;
  /** 可排序的表格欄位，規則同 `GraphQlListConfig.sortable` */
  sortable: readonly string[];
  /** 這個查詢額外接受的參數，key 為參數名、value 為 GraphQL 型別，例：`{ keyword: 'String', includeInactive: 'Boolean! = false' }` */
  params?: Record<string, string>;
  /** 查詢是否接受 `filters` 參數，預設 `true` */
  filters?: boolean;
}

/**
 * 依各模組不同的部分組出 GraphQL 分頁列表查詢設定，取代每個模組各寫一份查詢字串。
 * 組出的查詢固定帶 `$sort`、`$page`、`$size`，回傳 `{ total, items { ...fields } }`；規則見後端 repo
 * `docs/contracts/api-conventions.md` §5「列表查詢」。
 *
 * @example
 * ```typescript
 * protected listConfig = graphQlList({
 *   field: 'admins',
 *   fields: 'pk account name status',
 *   sortable: ['name', 'account', 'status'],
 *   params: { keyword: 'String', includeInactive: 'Boolean! = false' },
 * });
 * ```
 */
export function graphQlList(def: GraphQlListDef): GraphQlListConfig {
  const params = Object.entries(def.params ?? {});
  const withFilters = def.filters ?? true;
  const declared = [
    ...params.map(([name, type]) => `$${name}: ${type}`),
    ...(withFilters ? ['$filters: [ListFilter!]'] : []),
    '$sort: ListSort',
    '$page: Int!',
    '$size: Int!',
  ];
  const passed = [
    ...params.map(([name]) => `${name}: $${name}`),
    ...(withFilters ? ['filters: $filters'] : []),
    'sort: $sort',
    'page: $page',
    'size: $size',
  ];
  const operation = def.field.charAt(0).toUpperCase() + def.field.slice(1);
  const query = gql(
    `query ${operation}(${declared.join(', ')}) { ${def.field}(${passed.join(', ')}) { total items { ${def.fields} } } }`,
  );
  return { query, field: def.field, sortable: def.sortable };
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
