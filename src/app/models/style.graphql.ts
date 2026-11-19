import { Injectable, inject } from '@angular/core';
import { Apollo, gql } from 'apollo-angular';
import { Observable, map } from 'rxjs';
import { GraphQlListConfig } from '../core/services/graphql/graphql-page';
import { StyleEntity } from './style.model';

/** 造型部位查詢頁（GraphQL `styles`，後端分頁）。參數規則見後端 repo `docs/contracts/api-conventions.md` §5「列表查詢」。 */
export const STYLES_QUERY = gql`
  query Styles(
    $keyword: String
    $includeInactive: Boolean! = false
    $filters: [ListFilter!]
    $sort: ListSort
    $page: Int!
    $size: Int!
  ) {
    styles(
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
        speciesUid
        name
        isMulti
        seq
        status
        species {
          pk
          name
        }
      }
    }
  }
`;

export const STYLE_LIST: GraphQlListConfig = {
  query: STYLES_QUERY,
  field: 'styles',
  sortable: ['status', 'species.name', 'seq', 'name', 'isMulti'],
};

/** 全部部位（含停用，不分頁）與其選項（GraphQL `styleOptions`） */
export const STYLE_OPTIONS_QUERY = gql`
  query StyleOptions {
    styleOptions {
      pk
      speciesUid
      name
      isMulti
      seq
      status
      items {
        pk
        name
        seq
        status
      }
    }
  }
`;

/** 取全部造型部位與選項：訂單編輯頁的造型分頁使用；含停用，過濾見 `svcorder.model.ts` 的 `visibleStyles` */
@Injectable({ providedIn: 'root' })
export class StyleOptionsService {
  private apollo = inject(Apollo);

  all(): Observable<StyleEntity[]> {
    return this.apollo
      .query<{ styleOptions: StyleEntity[] }>({ query: STYLE_OPTIONS_QUERY, fetchPolicy: 'network-only' })
      .pipe(map((result) => result.data?.styleOptions ?? []));
  }
}
