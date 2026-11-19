import { gql } from 'apollo-angular';
import { GraphQlListConfig } from '../core/services/graphql/graphql-page';

/**
 * 毛孩列表（GraphQL `pets`），毛孩查詢頁與選毛孩開窗共用。參數規則見後端 repo `docs/contracts/api-conventions.md` §5「列表查詢」。
 *
 * 欄位涵蓋開窗選取後各編輯頁讀取的欄位（`AppointmentPetRef`、`SvcorderPetRef`：`speciesUid`、`varietyUid`、
 * `member.pk`、`variety.fee` 等），增減欄位前先確認那兩處。
 */
export const PETS_QUERY = gql`
  query Pets(
    $keyword: String
    $includeInactive: Boolean! = false
    $filters: [ListFilter!]
    $sort: ListSort
    $page: Int!
    $size: Int!
  ) {
    pets(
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
        petId
        name
        status
        sex
        speciesUid
        varietyUid
        member {
          pk
          memberId
          name
        }
        species {
          pk
          speciesId
          name
        }
        variety {
          pk
          name
          fee
        }
      }
    }
  }
`;

export const PET_LIST: GraphQlListConfig = {
  query: PETS_QUERY,
  field: 'pets',
  sortable: ['status', 'petId', 'name', 'species.name', 'variety.name', 'sex', 'member.name'],
};
