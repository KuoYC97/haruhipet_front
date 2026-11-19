import { Component, input } from '@angular/core';

/**
 * app-layout
 *
 * 頁面佈局組件：提供標準的上下分層結構，確保畫面能一致性地撐滿可用空間，並確保內部區域能正確捲動。
 * 主要提供三個可投影的區塊 (ng-content)：
 * - [top]：頂部區塊，通常放置操作列 (例如 app-query-bar 或 app-edit-bar)。可透過 showTop 控制是否渲染。
 * - [content]：主要內容區塊，自動填滿剩餘高度 (flex-1)，內容超出時整塊捲動 (overflow-y-auto)。通常放置表格 (app-query-grid) 或表單資料區。
 * - [bottom]：底部區塊，通常放置分頁控制或其他底部資訊。可透過 showBottom 控制是否渲染 (預設不顯示)。
 *
 * @example
 * <!-- 查詢頁面範例 -->
 * <app-layout>
 *   <app-query-bar top (add)="onAdd()" (searchClick)="fetchGridData()"></app-query-bar>
 *   <app-query-grid content [rowData]="gridData()" [colDefs]="colDefs"></app-query-grid>
 * </app-layout>
 *
 * @example
 * <!-- 編輯頁面範例 -->
 * <app-layout [showBottom]="false">
 *   <app-edit-bar top (save)="onSave()" (cancelClick)="onCancel()"></app-edit-bar>
 *   <div content class="w-full flex p-4" [formGroup]="form">
 *     <!-- 表單內容 -->
 *   </div>
 * </app-layout>
 */
@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [],
  template: `
    <div class="w-full h-full flex flex-col overflow-hidden">
      @if (showTop()) {
        <div class="w-auto min-h-fit shrink-0 z-20 mx-2.5">
          <ng-content select="[top]"></ng-content>
        </div>
      }

      <div class="flex-1 flex flex-col min-h-0 overflow-y-auto mx-2.5 gap-1.5">
        <ng-content select="[content]"></ng-content>
      </div>

      @if (showBottom()) {
        <div class="w-auto min-h-fit shrink-0 z-20">
          <ng-content select="[bottom]"></ng-content>
        </div>
      } @else {
        <div class="h-3 shrink-0"></div>
      }
    </div>
  `,
  styles: [],
})
export class LayoutComponent {
  showTop = input<boolean>(true);
  showBottom = input<boolean>(false);
}
