import { Injectable, inject } from '@angular/core';
import { Apollo, gql } from 'apollo-angular';
import { Observable, map } from 'rxjs';
import { GraphQlListConfig } from '../core/services/graphql/graphql-page';
import { SpeciesEntity } from './species.model';

/** 種類查詢頁（GraphQL `speciesPage`，後端分頁）。參數規則見後端 repo `docs/contracts/api-conventions.md` §5「列表查詢」。 */
export const SPECIES_PAGE_QUERY = gql`
  query SpeciesPage(
    $keyword: String
    $includeInactive: Boolean! = false
    $filters: [ListFilter!]
    $sort: ListSort
    $page: Int!
    $size: Int!
  ) {
    speciesPage(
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
        speciesId
        name
        status
      }
    }
  }
`;

export const SPECIES_LIST: GraphQlListConfig = {
  query: SPECIES_PAGE_QUERY,
  field: 'speciesPage',
  sortable: ['status', 'speciesId', 'name'],
};

/** 全部種類（含停用，不分頁）與其體型、品種、毛質（GraphQL `speciesOptions`） */
export const SPECIES_OPTIONS_QUERY = gql`
  query SpeciesOptions {
    speciesOptions {
      pk
      speciesId
      name
      status
      sizes {
        pk
        name
        weightMin
        status
      }
      varieties {
        pk
        name
        fee
        coattypeUid
        status
      }
      coats {
        pk
        name
        status
      }
    }
  }
`;

/**
 * 取全部種類與其體型、品種、毛質：毛孩、基本服務、加價服務、造型編輯頁與快速建檔視窗的下拉選單共用。
 * 含停用的種類與子項，是否列出停用由各呼叫端依情境決定。
 */
@Injectable({ providedIn: 'root' })
export class SpeciesOptionsService {
  private apollo = inject(Apollo);

  all(): Observable<SpeciesEntity[]> {
    return this.apollo
      .query<{ speciesOptions: SpeciesEntity[] }>({ query: SPECIES_OPTIONS_QUERY, fetchPolicy: 'network-only' })
      .pipe(map((result) => result.data?.speciesOptions ?? []));
  }
}
