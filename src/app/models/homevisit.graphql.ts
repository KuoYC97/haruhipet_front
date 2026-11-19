import { gql } from 'apollo-angular';
import { GraphQlListConfig } from '../core/services/graphql/graphql-page';

/** 到府費率列表（GraphQL `homevisits`）。參數規則見後端 repo `docs/contracts/api-conventions.md` §5「列表查詢」。 */
export const HOMEVISITS_QUERY = gql`
  query Homevisits(
    $includeInactive: Boolean! = false
    $filters: [ListFilter!]
    $sort: ListSort
    $page: Int!
    $size: Int!
  ) {
    homevisits(includeInactive: $includeInactive, filters: $filters, sort: $sort, page: $page, size: $size) {
      total
      items {
        pk
        kmMin
        kmMax
        fee
        status
      }
    }
  }
`;

export const HOMEVISIT_LIST: GraphQlListConfig = {
  query: HOMEVISITS_QUERY,
  field: 'homevisits',
  sortable: ['status', 'kmMin', 'kmMax', 'fee'],
};
