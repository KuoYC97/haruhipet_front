import { gql } from 'apollo-angular';
import { GraphQlListConfig } from '../core/services/graphql/graphql-page';

/**
 * 加價服務列表（GraphQL `extrasvcs`），加價服務查詢頁與選加價服務開窗共用。參數規則見後端 repo
 * `docs/contracts/api-conventions.md` §5「列表查詢」。開窗選取後各編輯頁讀取 `pk`、`name`、`speciesUid`（`AppointmentSvcRef`、`SvcorderSvcRef`）。
 */
export const EXTRASVCS_QUERY = gql`
  query Extrasvcs(
    $keyword: String
    $includeInactive: Boolean! = false
    $filters: [ListFilter!]
    $sort: ListSort
    $page: Int!
    $size: Int!
  ) {
    extrasvcs(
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
        extrasvcId
        name
        speciesUid
        status
        species {
          pk
          name
        }
      }
    }
  }
`;

export const EXTRASVC_LIST: GraphQlListConfig = {
  query: EXTRASVCS_QUERY,
  field: 'extrasvcs',
  sortable: ['status', 'extrasvcId', 'name', 'species.name'],
};
