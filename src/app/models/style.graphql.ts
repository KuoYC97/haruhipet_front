import { Injectable, inject } from '@angular/core';
import { Apollo, gql } from 'apollo-angular';
import { Observable, map } from 'rxjs';
import { StyleEntity } from './style.model';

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
