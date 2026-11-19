import { gql } from 'apollo-angular';
import { GraphQlListConfig } from '../core/services/graphql/graphql-page';

/**
 * 基本服務列表（GraphQL `basicsvcs`），基本服務查詢頁與選基本服務開窗共用。參數規則見後端 repo
 * `docs/contracts/api-conventions.md` §5「列表查詢」。開窗選取後各編輯頁讀取 `pk`、`name`、`speciesUid`（`AppointmentSvcRef`、`SvcorderSvcRef`）。
 */
export const BASICSVCS_QUERY = gql`
  query Basicsvcs(
    $keyword: String
    $includeInactive: Boolean! = false
    $filters: [ListFilter!]
    $sort: ListSort
    $page: Int!
    $size: Int!
  ) {
    basicsvcs(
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
        basicsvcId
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

export const BASICSVC_LIST: GraphQlListConfig = {
  query: BASICSVCS_QUERY,
  field: 'basicsvcs',
  sortable: ['status', 'basicsvcId', 'name', 'species.name'],
};
