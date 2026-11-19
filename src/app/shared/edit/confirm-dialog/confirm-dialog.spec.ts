import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConfirmDialogComponent, ConfirmDialogData } from './confirm-dialog';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';

describe('ConfirmDialogComponent', () => {
  let component: ConfirmDialogComponent;
  let fixture: ComponentFixture<ConfirmDialogComponent>;
  let mockDialogRef: { close: jest.Mock };
  let dummyData: ConfirmDialogData;

  beforeEach(async () => {
    mockDialogRef = {
      close: jest.fn(),
    };

    dummyData = {
      message: '您確定要刪除這筆資料嗎？',
      showCancel: true,
    };

    await TestBed.configureTestingModule({
      imports: [ConfirmDialogComponent],
      providers: [
        { provide: MatDialogRef, useValue: mockDialogRef },
        { provide: MAT_DIALOG_DATA, useValue: dummyData },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ConfirmDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('應該成功建立元件', () => {
    expect(component).toBeTruthy();
  });

  it('應該渲染出正確的提示內文', () => {
    const textEl = fixture.nativeElement.querySelector('mat-dialog-content p');
    expect(textEl).toBeTruthy();
    expect(textEl.textContent).toContain('您確定要刪除這筆資料嗎？');
  });

  it('點擊確定按鈕時，應該呼叫 dialogRef.close(true)', () => {
    const buttons = fixture.nativeElement.querySelectorAll('mat-dialog-actions button');
    // 第一個按鈕是取消，第二個按鈕是確定
    const confirmBtn = buttons[1] as HTMLButtonElement;
    confirmBtn.click();
    expect(mockDialogRef.close).toHaveBeenCalledWith(true);
  });

  it('點擊取消按鈕時，應該呼叫 dialogRef.close(false)', () => {
    const buttons = fixture.nativeElement.querySelectorAll('mat-dialog-actions button');
    const cancelBtn = buttons[0] as HTMLButtonElement;
    cancelBtn.click();
    expect(mockDialogRef.close).toHaveBeenCalledWith(false);
  });

  describe('showCancel 為 false 時', () => {
    beforeEach(async () => {
      // 重新建立一個不顯示取消按鈕的測試環境
      mockDialogRef = {
        close: jest.fn(),
      };

      dummyData = {
        message: '警告訊息',
        showCancel: false,
      };

      await TestBed.resetTestingModule();
      await TestBed.configureTestingModule({
        imports: [ConfirmDialogComponent],
        providers: [
          { provide: MatDialogRef, useValue: mockDialogRef },
          { provide: MAT_DIALOG_DATA, useValue: dummyData },
        ],
      }).compileComponents();

      fixture = TestBed.createComponent(ConfirmDialogComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();
    });

    it('應該隱藏取消按鈕，只顯示確定按鈕', () => {
      const buttons = fixture.nativeElement.querySelectorAll('mat-dialog-actions button');
      expect(buttons.length).toBe(1);
      expect(buttons[0].textContent).toContain('確定');
    });
  });
});
