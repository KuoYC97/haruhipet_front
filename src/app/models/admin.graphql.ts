import { gql } from 'apollo-angular';
import { GraphQlListConfig } from '../core/services/graphql/graphql-page';

/** 管理員列表（GraphQL `admins`，不含密碼）。參數規則見後端 repo `docs/contracts/api-conventions.md` §5「列表查詢」。 */
export const ADMINS_QUERY = gql`
  query Admins(
    $keyword: String
    $includeInactive: Boolean! = false
    $filters: [ListFilter!]
    $sort: ListSort
    $page: Int!
    $size: Int!
  ) {
    admins(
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
        account
        name
        status
      }
    }
  }
`;

export const ADMIN_LIST: GraphQlListConfig = {
  query: ADMINS_QUERY,
  field: 'admins',
  sortable: ['name', 'account', 'status'],
};
