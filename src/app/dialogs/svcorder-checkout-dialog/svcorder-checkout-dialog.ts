import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { finalize } from 'rxjs';
import { ApiService } from '../../core/services/api/api.service';
import { PAY_METHOD_LABEL, PayMethod, SvcorderEntity } from '../../models/svcorder.model';
import { FormFieldComponent } from '../../shared/edit/forms/form-field/form-field';
import { InputRadioComponent, RadioOption } from '../../shared/edit/forms/inputs/input-radio/input-radio';
import { AmountPipe } from '../../shared/pipes/amount/amount';

/** 開啟結帳視窗時傳入 */
export interface SvcorderCheckoutData {
  pk: string;
  ver: number | null;
  totalAmount: number;
}

/**
 * 訂單結帳視窗 (Svcorder Checkout Dialog Component)
 *
 * 顯示應收總額、選付款方式，按「確認結帳」呼叫 `POST /svcorder/checkout`（body `{ pk, payMethod, ver }`）。
 * 成功回傳更新後的 SvcorderEntity 並關閉；有明細未定價等錯誤時後端回 400，訊息由 ApiService 顯示，視窗保持開啟。
 * 取消或右上角關閉回傳 `undefined`。
 *
 * @example
 * ```typescript
 * this.dialog
 *   .open(SvcorderCheckoutDialogComponent, {
 *     width: '480px',
 *     panelClass: 'k-dialog-panel',
 *     data: { pk: order.pk, ver: order.ver, totalAmount: order.totalAmount } satisfies SvcorderCheckoutData,
 *   })
 *   .afterClosed()
 *   .subscribe((res?: SvcorderEntity) => {
 *     if (res) this.setFormData(res);
 *   });
 * ```
 */
@Component({
  selector: 'app-svcorder-checkout-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    FormFieldComponent,
    InputRadioComponent,
    AmountPipe,
  ],
  template: `
    <h2 mat-dialog-title>
      <span class="title-label">結帳</span>
      <button mat-icon-button (click)="onClose()" title="關閉"><mat-icon>close</mat-icon></button>
    </h2>
    <mat-dialog-content>
      <div class="dialog-content">
        <app-form-field title="應收總額" [width]="100" [titleWidth]="90">
          <input type="text" class="k-input text-right" [value]="data.totalAmount | amount" readonly />
        </app-form-field>
        <app-form-field title="付款方式" [width]="100" [titleWidth]="90" [required]="true">
          <app-input-radio [options]="payOptions" [itemWidth]="33" [formControl]="payMethod"></app-input-radio>
        </app-form-field>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="onClose()">取消</button>
      <button mat-flat-button color="primary" [disabled]="payMethod.invalid || isSubmitting()" (click)="onConfirm()">
        確認結帳
      </button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      h2 {
        display: flex;
        align-items: center;
        justify-content: space-between;
        background-color: #e5e7eb;
        padding: 6px 8px 6px 24px;
        margin-bottom: 20px;

        .title-label {
          flex: 1;
        }
      }

      .dialog-content {
        display: flex;
        flex-wrap: wrap;
      }

      mat-dialog-actions {
        gap: 8px;

        button {
          min-width: 80px;
          border-radius: 12px;
        }
      }
    `,
  ],
})
export class SvcorderCheckoutDialogComponent {
  private dialogRef = inject(MatDialogRef<SvcorderCheckoutDialogComponent>);
  private apiService = inject(ApiService);
  private destroyRef = inject(DestroyRef);
  data = inject<SvcorderCheckoutData>(MAT_DIALOG_DATA);

  payMethod = new FormControl<PayMethod | null>(null, Validators.required);
  payOptions: RadioOption[] = (Object.keys(PAY_METHOD_LABEL) as PayMethod[]).map((value) => ({
    label: PAY_METHOD_LABEL[value],
    value,
  }));
  isSubmitting = signal(false);

  onConfirm(): void {
    if (this.payMethod.invalid || this.isSubmitting()) return;
    this.isSubmitting.set(true);
    this.apiService
      .post<SvcorderEntity>('svcorder/checkout', {
        pk: this.data.pk,
        payMethod: this.payMethod.value,
        ver: this.data.ver,
      })
      .pipe(
        finalize(() => this.isSubmitting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (order) => this.dialogRef.close(order),
        error: (err) => console.error('Checkout error:', err),
      });
  }

  onClose(): void {
    this.dialogRef.close();
  }
}
