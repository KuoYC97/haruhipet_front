import { InMemoryCache } from '@apollo/client';
import { cacheConfig } from './apollo.config';
import { gql } from 'apollo-angular';

/** 毛孩分頁查詢的樣本，只用來驗證快取合併規則 */
const PETS_QUERY = gql`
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

describe('Apollo cacheConfig', () => {
  const page = (pk: string, name: string) => ({
    pets: {
      __typename: 'PetPage',
      total: 1,
      items: [
        {
          __typename: 'Pet',
          pk,
          petId: `P-${pk}`,
          name,
          status: 'ACTIVE',
          sex: 'M',
          speciesUid: 's1',
          varietyUid: null,
          member: { __typename: 'PetMember', pk: 'm1', memberId: 'M00001', name: '王小明' },
          species: { __typename: 'PetSpecies', pk: 's1', speciesId: 'S01', name: '狗' },
          variety: null,
        },
      ],
    },
  });
  const write = (cache: InMemoryCache, variables: Record<string, unknown>, data: ReturnType<typeof page>) =>
    cache.writeQuery({ query: PETS_QUERY, variables: { page: 0, size: 100, ...variables }, data });

  it('不同條件的 pets 結果只保留最新一份', () => {
    const cache = new InMemoryCache(cacheConfig);
    write(cache, { keyword: null }, page('p1', '小白'));
    write(cache, { keyword: '小黑', sort: { field: 'NAME', direction: 'ASC' } }, page('p2', '小黑'));

    const root = cache.extract()['ROOT_QUERY'] ?? {};
    const petsKeys = Object.keys(root).filter((key) => key.startsWith('pets'));
    expect(petsKeys).toEqual(['pets']);
  });

  it('毛孩、飼主依 pk 各存一份', () => {
    const cache = new InMemoryCache(cacheConfig);
    write(cache, {}, page('p1', '小白'));

    const keys = Object.keys(cache.extract());
    expect(keys).toEqual(
      expect.arrayContaining(['Pet:{"pk":"p1"}', 'PetMember:{"pk":"m1"}', 'PetSpecies:{"pk":"s1"}']),
    );
  });
});
