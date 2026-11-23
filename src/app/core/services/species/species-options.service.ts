import { Injectable, inject } from '@angular/core';
import { Apollo, gql } from 'apollo-angular';
import { Observable, map } from 'rxjs';
import { SpeciesEntity } from '../../../models/species.model';

/** 全部種類（含停用，不分頁）與其體型、品種、毛質（GraphQL `speciesOptions`） */
const SPECIES_OPTIONS_QUERY = gql`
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
