import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { SvcorderCheckoutDialogComponent } from './svcorder-checkout-dialog';
import { ApiService } from '../../core/services/api/api.service';

describe('SvcorderCheckoutDialogComponent', () => {
  function setup(post: jest.Mock) {
    const close = jest.fn();
    TestBed.configureTestingModule({
      imports: [SvcorderCheckoutDialogComponent, NoopAnimationsModule],
      providers: [
        { provide: ApiService, useValue: { post } },
        { provide: MatDialogRef, useValue: { close } },
        { provide: MAT_DIALOG_DATA, useValue: { pk: 'o-1', ver: 2, totalAmount: 1000 } },
      ],
    });
    const fixture = TestBed.createComponent(SvcorderCheckoutDialogComponent);
    fixture.detectChanges();
    return { dialog: fixture.componentInstance, close };
  }

  it('選付款方式後確認結帳，呼叫 checkout 並以回傳訂單關窗', () => {
    const order = { pk: 'o-1', status: 'COMPLETED' };
    const post = jest.fn().mockReturnValue(of(order));
    const { dialog, close } = setup(post);

    dialog.payMethod.setValue('CASH');
    dialog.onConfirm();

    expect(post).toHaveBeenCalledWith('svcorder/checkout', { pk: 'o-1', payMethod: 'CASH', ver: 2 });
    expect(close).toHaveBeenCalledWith(order);
  });

  it('未選付款方式時不送出', () => {
    const post = jest.fn();
    const { dialog } = setup(post);

    dialog.onConfirm();

    expect(post).not.toHaveBeenCalled();
  });

  it('結帳失敗（如明細未定價回 400）時視窗保持開啟', () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const post = jest.fn().mockReturnValue(throwError(() => new HttpErrorResponse({ status: 400 })));
    const { dialog, close } = setup(post);

    dialog.payMethod.setValue('TRANSFER');
    dialog.onConfirm();

    expect(close).not.toHaveBeenCalled();
    expect(dialog.isSubmitting()).toBe(false);
  });
});
