import { Component, effect, inject, input, signal } from '@angular/core';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';

/**
 * 編輯對話框外包裝元件 (Edit Dialog Component)
 *
 * 提供統一的彈窗編輯畫面佈局，內建彈窗標題、關閉按鈕，並根據目前的操作模式（新增、編輯、檢視）
 * 自動切換「編輯」、「儲存」、「取消」按鈕。
 * 同時會自動控制傳入之 FormGroup 的啟用 (enable) 與禁用 (disable) 狀態。
 *
 * @example
 * ```html
 * <!-- 編輯彈窗 HTML 使用範例 -->
 * <app-edit-dialog
 *   title="編輯會員資料"
 *   [form]="memberForm"
 *   [mode]="editMode"
 *   width="600px">
 *   <div [formGroup]="memberForm">
 *     <!-- 表單欄位 -->
 *     <app-form-field title="姓名">
 *       <input formControlName="name" class="k-input" />
 *     </app-form-field>
 *   </div>
 * </app-edit-dialog>
 * ```
 */
@Component({
  selector: 'app-edit-dialog',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule, MatIconModule, ReactiveFormsModule, TranslateModule],
  host: {
    '[style.width]': 'width()',
    '[style.height]': 'height()',
  },
  template: `
    <h2 mat-dialog-title>
      <span class="title-label">{{ title() }}</span>
      <button mat-icon-button (click)="onClose()" title="關閉">
        <mat-icon>close</mat-icon>
      </button>
    </h2>

    <mat-dialog-content>
      <div class="dialog-content">
        <ng-content></ng-content>
      </div>
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      @if (isEditing()) {
        <button mat-button (click)="onCancel()">取消</button>
        <button mat-flat-button color="primary" [disabled]="form().invalid" (click)="onSave()">儲存</button>
      } @else {
        <button mat-flat-button color="primary" (click)="onEdit()">編輯</button>
      }
    </mat-dialog-actions>
  `,
  styles: [
    `
      :host {
        display: block;
        max-width: 100%;
      }

      h2 {
        display: flex;
        align-items: center;
        justify-content: space-between;
        background-color: #e5e7eb;
        padding: 6px 8px 6px 24px !important;
        margin-bottom: 20px !important;

        .title-label {
          flex: 1;
          text-align: left;
        }

        button[mat-icon-button] {
          width: 40px;
          height: 40px;
        }
      }

      .dialog-content {
        display: flex;
        flex-wrap: wrap;
      }

      mat-dialog-actions {
        gap: 8px !important;

        button {
          border-radius: 12px !important;
          width: 80px;
          margin: 0 !important;
        }
      }
    `,
  ],
})
export class EditDialogComponent {
  private editDlg = inject(MatDialogRef<EditDialogComponent>);

  title = input.required<string>();
  form = input.required<FormGroup>();
  mode = input.required<'a' | 'm' | 'b'>();

  width = input<string>('800px');
  height = input<string>('auto');

  isEditing = signal(false);

  private initialValue: unknown;

  constructor() {
    effect(() => {
      const mode = this.mode();
      if (mode === 'a') {
        this.isEditing.set(true);
      } else {
        this.isEditing.set(false);
      }
    });

    effect(() => {
      const isEditing = this.isEditing();
      const form = this.form();
      if (isEditing) {
        this.initialValue = this.form().getRawValue();
        form.enable({ emitEvent: false });
      } else {
        form.disable({ emitEvent: false });
      }
    });
  }

  onEdit() {
    this.isEditing.set(true);
  }

  onSave() {
    this.editDlg.close(this.form().getRawValue());
  }

  onCancel() {
    if (this.mode() === 'm' && this.isEditing()) {
      this.form().reset(this.initialValue);
      this.isEditing.set(false);
      return;
    }
    this.onClose();
  }

  onClose() {
    this.editDlg.close();
  }
}
