import { Component, inject, input } from '@angular/core';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';

/**
 * 確認彈窗資料傳入介面 (Confirm Dialog Data)
 */
export interface ConfirmDialogData {
  message: string;
  showCancel?: boolean;
}

/**
 * 通用確認對話框元件 (Confirm Dialog Component)
 *
 * 用於展示標準的「提示」訊息，並提供「確定」與「取消」按鈕供使用者做二次確認。
 *
 * @example
 * ```typescript
 * // 在父元件中開啟確認彈窗的範例
 * const dialogRef = this.dialog.open(ConfirmDialogComponent, {
 *   data: {
 *     message: '確定要刪除此筆資料嗎？',
 *     showCancel: true // 預設為 true，若設為 false 則隱藏取消按鈕
 *   } as ConfirmDialogData
 * });
 *
 * dialogRef
 *   .afterClosed()
 *   .pipe(takeUntilDestroyed(this.destroyRef))
 *   .subscribe((result: boolean) => {
 *     if (result) {
 *       // 使用者點擊了「確定」
 *       this.doDelete();
 *     }
 *   });
 * ```
 */
@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule],
  host: {
    '[style.width]': 'width()',
    '[style.height]': 'height()',
  },
  template: `
    <h2 mat-dialog-title>
      <span>提示</span>
    </h2>

    <mat-dialog-content>
      <p>{{ data.message }}</p>
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      @if (data.showCancel !== false) {
        <button mat-button (click)="onCancel()">取消</button>
      }
      <button mat-flat-button color="primary" (click)="onConfirm()">確定</button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 500px;
        /* 窄畫面時對話框外框比 500px 窄，不限制會讓按鈕被切掉 */
        max-width: 100%;
      }

      h2 {
        display: flex;
        align-items: center !important;
        background-color: #e5e7eb;
        padding: 6px 24px;
        margin-bottom: 20px !important;
      }

      mat-dialog-content {
        p {
          font-size: 16px !important;
        }
      }

      mat-dialog-actions {
        gap: 12px;
        button {
          border-radius: 12px !important;
          width: auto;
          margin: 0 !important;
        }
        .btn-delete {
          background-color: #e5e7eb !important;
        }
      }
    `,
  ],
})
export class ConfirmDialogComponent {
  readonly dialogRef = inject(MatDialogRef<ConfirmDialogComponent>);
  readonly data = inject<ConfirmDialogData>(MAT_DIALOG_DATA);

  width = input<string>('500px');
  height = input<string>('auto');

  onCancel(): void {
    this.dialogRef.close(false);
  }

  onConfirm(): void {
    this.dialogRef.close(true);
  }
}
