import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InputPopupComponent } from './input-popup';
import { MatDialog } from '@angular/material/dialog';
import { of } from 'rxjs';
import { Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';

@Component({
  template: '<div>Dummy Dialog</div>',
  standalone: true,
})
class DummyDialogComponent {}

describe('InputPopupComponent', () => {
  let component: InputPopupComponent;
  let fixture: ComponentFixture<InputPopupComponent>;
  let mockMatDialog: { open: jest.Mock };
  let mockDialogRef: { afterClosed: jest.Mock };

  beforeEach(async () => {
    mockDialogRef = {
      afterClosed: jest.fn(() => of({ id: 99, name: '張三' })),
    };

    mockMatDialog = {
      open: jest.fn(() => mockDialogRef),
    };

    await TestBed.configureTestingModule({
      imports: [InputPopupComponent, ReactiveFormsModule],
      providers: [{ provide: MatDialog, useValue: mockMatDialog }],
    }).compileComponents();

    fixture = TestBed.createComponent(InputPopupComponent);
    component = fixture.componentInstance;

    // 設定必填的 Signal input
    fixture.componentRef.setInput('dlgComponent', DummyDialogComponent);
    fixture.detectChanges();
  });

  it('應該成功建立元件', () => {
    expect(component).toBeTruthy();
  });

  describe('Dialog 互動與回填功能', () => {
    it('點擊開啟並關閉 Dialog 應回填完整物件，且 displayValue 顯示指定欄位', () => {
      const inputEl = fixture.nativeElement.querySelector('.popup-text') as HTMLInputElement;
      inputEl.click();
      fixture.detectChanges();

      expect(mockMatDialog.open).toHaveBeenCalled();
      expect(component.formControl.value).toEqual({ id: 99, name: '張三' });
      expect(component.displayValue()).toBe('張三');
    });

    it('載入既有資料（整筆）時，顯示 displayField 欄位而非 id', () => {
      component.writeValue({ id: 99, name: '張三' });
      fixture.detectChanges();

      expect(component.displayValue()).toBe('張三');
    });
  });

  describe('清除欄位功能 (clearValue)', () => {
    it('點擊清除按鈕應清空值，且對外觸發 onChange', () => {
      const spyOnChange = jest.fn();
      component.registerOnChange(spyOnChange);

      // 先模擬填入值
      component.writeValue({ id: 99, name: '張三' });
      fixture.detectChanges();

      // 檢查按鈕是否存在並模擬點擊
      const clearBtn = fixture.nativeElement.querySelector('.clear-btn') as HTMLButtonElement;
      expect(clearBtn).toBeTruthy();
      clearBtn.click();
      fixture.detectChanges();

      expect(component.formControl.value).toBeNull();
      expect(component.displayValue()).toBe('');
      expect(spyOnChange).toHaveBeenCalledWith(null);
    });
  });

  describe('禁用狀態控制 (setDisabledState)', () => {
    it('當處於禁用狀態時，點擊輸入框不應該觸發 MatDialog 彈窗', () => {
      fixture.componentRef.setInput('dlgComponent', DummyDialogComponent);
      component.setDisabledState(true);
      fixture.detectChanges();

      const inputEl = fixture.nativeElement.querySelector('.popup-text') as HTMLInputElement;
      inputEl.click();
      fixture.detectChanges();

      expect(mockMatDialog.open).not.toHaveBeenCalled();
    });
  });
});
