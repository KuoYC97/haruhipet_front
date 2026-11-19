import { Injectable, inject } from '@angular/core';
import { Apollo, gql } from 'apollo-angular';
import { Observable, map } from 'rxjs';
import { GraphQlListConfig } from '../core/services/graphql/graphql-page';
import { MenuEntity } from './menu.model';

/** 選單查詢頁的一列：多帶上層節點的顯示名稱 */
export type MenuRow = MenuEntity & { parent?: { nodeId: string; label: string } | null };

/** 選單查詢頁（GraphQL `menus`，後端分頁）。參數規則見後端 repo `docs/contracts/api-conventions.md` §5「列表查詢」。 */
export const MENUS_QUERY = gql`
  query Menus(
    $keyword: String
    $includeInactive: Boolean! = false
    $filters: [ListFilter!]
    $sort: ListSort
    $page: Int!
    $size: Int!
  ) {
    menus(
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
        nodeId
        label
        parentId
        path
        seq
        status
        parent {
          pk
          nodeId
          label
        }
      }
    }
  }
`;

export const MENU_LIST: GraphQlListConfig = {
  query: MENUS_QUERY,
  field: 'menus',
  sortable: ['status', 'nodeId', 'parentId', 'label', 'path', 'seq'],
};

/** 全部節點（含停用，不分頁），GraphQL `menuOptions` */
export const MENU_OPTIONS_QUERY = gql`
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
