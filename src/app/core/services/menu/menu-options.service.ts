import { Injectable, inject } from '@angular/core';
import { Apollo, gql } from 'apollo-angular';
import { Observable, map } from 'rxjs';
import { MenuEntity } from '../../../models/menu.model';

/** 全部節點（含停用，不分頁），GraphQL `menuOptions` */
const MENU_OPTIONS_QUERY = gql`
  query MenuOptions {
    menuOptions {
      pk
      nodeId
      label
      parentId
      path
      icon
      type
      seq
      status
    }
  }
`;

/** 取全部選單節點：側邊選單建樹與選單編輯頁（上層節點選項、路徑重複檢查）共用 */
@Injectable({ providedIn: 'root' })
export class MenuOptionsService {
  private apollo = inject(Apollo);

  all(): Observable<MenuEntity[]> {
    return this.apollo
      .query<{ menuOptions: MenuEntity[] }>({ query: MENU_OPTIONS_QUERY, fetchPolicy: 'network-only' })
      .pipe(map((result) => result.data?.menuOptions ?? []));
  }
}
