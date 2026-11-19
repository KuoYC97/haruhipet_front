import { gql } from 'apollo-angular';
import { GraphQlListConfig } from '../core/services/graphql/graphql-page';

/**
 * 會員列表（GraphQL `members`），會員查詢頁與選會員開窗共用。參數規則見後端 repo `docs/contracts/api-conventions.md` §5「列表查詢」。
 */
export const MEMBERS_QUERY = gql`
  query Members(
    $keyword: String
    $includeInactive: Boolean! = false
    $filters: [ListFilter!]
    $sort: ListSort
    $page: Int!
    $size: Int!
  ) {
    members(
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
        memberId
        name
        mobilePhone
        phone
        status
      }
    }
  }
`;

export const MEMBER_LIST: GraphQlListConfig = {
  query: MEMBERS_QUERY,
  field: 'members',
  sortable: ['status', 'memberId', 'name', 'mobilePhone'],
};
