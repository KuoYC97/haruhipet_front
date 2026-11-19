import { gql } from 'apollo-angular';
import { GraphQlListConfig } from '../core/services/graphql/graphql-page';

/** 共用代碼類別列表（GraphQL `codes`）。參數規則見後端 repo `docs/contracts/api-conventions.md` §5「列表查詢」。 */
export const CODES_QUERY = gql`
  query Codes(
    $keyword: String
    $includeInactive: Boolean! = false
    $filters: [ListFilter!]
    $sort: ListSort
    $page: Int!
    $size: Int!
  ) {
    codes(
      keyword: $keyword
      includeInactive: $includeInactive
      filters: $filters
      sort: $sort
      page: $page
      size: $size
    ) {
      total
      items {
        pk
        codeId
        name
        status
      }
    }
  }
`;

export const CODE_LIST: GraphQlListConfig = {
  query: CODES_QUERY,
  field: 'codes',
  sortable: ['status', 'codeId', 'name'],
};

/** 選代碼開窗（GraphQL `codeItems`）：`codeId` 類別底下啟用的明細，類別停用或不存在時為空。 */
export const CODE_ITEMS_QUERY = gql`
  query CodeItems($codeId: String!, $keyword: String, $sort: ListSort, $page: Int!, $size: Int!) {
    codeItems(codeId: $codeId, keyword: $keyword, sort: $sort, page: $page, size: $size) {
      total
      items {
        pk
        codeItemId
        name
        seq
        status
      }
    }
  }
`;

export const CODE_ITEM_LIST: GraphQlListConfig = {
  query: CODE_ITEMS_QUERY,
  field: 'codeItems',
  sortable: ['codeItemId', 'name', 'seq'],
};
