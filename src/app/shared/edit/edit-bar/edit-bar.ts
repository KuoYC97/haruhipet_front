import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { TranslateModule } from '@ngx-translate/core';

/**
 * 編輯與狀態操作工具列元件 (Edit Bar Component)
 *
 * 用於頁面頂部，提供不同模式下的操作按鈕排版。
 * - `b` 模式（檢視模式）：提供「新增」、「編輯」、「刪除」等按鈕。
 * - `a` 或 `m` 模式（編輯/新增模式）：提供「儲存」、「取消」等按鈕。
 *
 * 亦支援內容投影 (ng-content) 供置入額外按鈕。
 *
 * @example
 * ```html
 * <!-- 檢視模式用法 -->
 * <app-edit-bar
 *   mode="b"
 *   [showDelete]="false"
 *   (add)="onAdd()"
 *   (edit)="onEdit()">
 * </app-edit-bar>
 * ```
 *
 * @example
 * ```html
 * <!-- 編輯/新增模式用法 -->
 * <app-edit-bar
 *   mode="a"
 *   (save)="onSave()"
 *   (cancelClick)="onCancel()">
 *   <!-- 額外投影按鈕 -->
 *   <button mat-flat-button color="accent" (click)="onCheck()">檢核資料</button>
 * </app-edit-bar>
 * ```
 *
 * @example
 * ```html
 * <!-- 檢視模式帶啟用/停用按鈕：showStatus 預設 false，需明確開啟 -->
 * <app-edit-bar
 *   mode="b"
 *   [showStatus]="true"
 *   [isActive]="isActive"
 *   [statusDisabled]="isSubmitting()"
 *   (add)="onAdd()"
 *   (edit)="onEdit()"
 *   (statusToggle)="toggleStatus()">
 * </app-edit-bar>
 * ```
 */
@Component({
  selector: 'app-edit-bar',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, TranslateModule],
  template: `
    <div class="toolbar">
      @if (mode() === 'b') {
        @if (showAdd()) {
          <button type="button" mat-stroked-button class="k-barbutton" (click)="add.emit()">
            <mat-icon>add</mat-icon>
            {{ 'common.add' | translate }}
          </button>
        }
        @if (showEdit()) {
          <button type="button" mat-stroked-button class="k-barbutton" (click)="edit.emit()">
            <mat-icon>edit</mat-icon>
            {{ 'common.edit' | translate }}
          </button>
        }
        @if (showDelete()) {
          <button type="button" mat-stroked-button class="k-barbutton" (click)="delete.emit()">
            <mat-icon>delete</mat-icon>
            {{ 'common.delete' | translate }}
          </button>
        }
        @if (showStatus()) {
          <button
            type="button"
            mat-stroked-button
            class="k-barbutton"
            [disabled]="statusDisabled()"
            (click)="statusToggle.emit()"
          >
            <mat-icon>{{ isActive() ? 'block' : 'check_circle' }}</mat-icon>
            {{ isActive() ? '停用' : '啟用' }}
          </button>
        }
      } @else {
        @if (showSave()) {
          <button type="button" mat-stroked-button class="k-barbutton" (click)="save.emit()">
            <mat-icon>save</mat-icon>
            {{ 'common.save' | translate }}
          </button>
        }
        @if (showCancel()) {
          <button type="button" mat-stroked-button class="k-barbutton" (click)="cancelClick.emit()">
            <mat-icon>cancel</mat-icon>
            {{ 'common.cancel' | translate }}
          </button>
        }
      }

      <ng-content></ng-content>
    </div>
  `,
  styles: [
    `
      .toolbar {
        display: flex;
        box-sizing: border-box;
        padding: 6px 0;
        gap: 8px;
        align-items: center;
        flex-wrap: nowrap;
        overflow-x: auto;
        scrollbar-width: none;
        &::-webkit-scrollbar {
          display: none;
        }
      }
    `,
  ],
})
export class EditBarComponent {
  mode = input.required<'a' | 'm' | 'b'>();

  showAdd = input(true);
  showEdit = input(true);
  showDelete = input(true);
  showSave = input(true);
  showCancel = input(true);
  showStatus = input(false);

  isActive = input(false);
  statusDisabled = input(false);

  add = output<void>();
  edit = output<void>();
  delete = output<void>();
  save = output<void>();
  cancelClick = output<void>();
  statusToggle = output<void>();
}
