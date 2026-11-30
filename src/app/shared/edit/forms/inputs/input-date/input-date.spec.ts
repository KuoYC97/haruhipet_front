import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InputDateComponent } from './input-date';
import { ReactiveFormsModule } from '@angular/forms';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { provideAppDateLocale } from '../../../../../core/services/date-locale/date-locale';

describe('InputDateComponent', () => {
  let component: InputDateComponent;
  let fixture: ComponentFixture<InputDateComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InputDateComponent, ReactiveFormsModule, NoopAnimationsModule],
      providers: [provideAppDateLocale()],
    }).compileComponents();

    fixture = TestBed.createComponent(InputDateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('應該成功建立元件', () => {
    expect(component).toBeTruthy();
  });

  describe('ControlValueAccessor 寫入測試 (writeValue)', () => {
    it('寫入符合 yyyy-MM-dd 的字串時，能正確轉為 Date 並賦予內部 formControl', () => {
      component.writeValue('2024-05-20');
      const dateValue = component.formControl.value;
      expect(dateValue).toBeInstanceOf(Date);
      expect(dateValue?.getFullYear()).toBe(2024);
      expect(dateValue?.getMonth()).toBe(4); // 5月在 JS Date 是 4
      expect(dateValue?.getDate()).toBe(20);
    });

    it('寫入 null 或空字串時，內部 formControl 應為 null', () => {
      component.writeValue(null);
      expect(component.formControl.value).toBeNull();
    });

    it('寫入非預期格式字串時，內部 formControl 應清空為 null', () => {
      component.writeValue('invalid-date-format');
      expect(component.formControl.value).toBeNull();
    });
  });

  it('輸入框以 yyyy-MM-dd 顯示日期', () => {
    component.writeValue('1985-06-12');
    fixture.detectChanges();

    const input: HTMLInputElement = fixture.nativeElement.querySelector('input.date-text');
    expect(input.value).toBe('1985-06-12');
  });

  it('開啟日曆按鈕的讀屏文字為繁中', () => {
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('mat-datepicker-toggle button');
    expect(button.getAttribute('aria-label')).toBe('開啟日曆');
  });

  describe('交互功能測試', () => {
    it('點擊清除按鈕 (clearValue) 應清空數值並觸發 onChange', () => {
      // 設置初始值
      component.formControl.setValue(new Date(2024, 0, 1));
      let emittedValue: string | null | undefined;
      component.registerOnChange((val) => (emittedValue = val));

      // 模擬點擊事件
      const mockEvent = new MouseEvent('click');
      jest.spyOn(mockEvent, 'stopPropagation');

      component.clearValue(mockEvent);

      expect(component.formControl.value).toBeNull();
      expect(emittedValue).toBeNull();
      expect(mockEvent.stopPropagation).toHaveBeenCalled();
    });

    it('變更日期 (onDateChange) 時，應格式化為 yyyy-MM-dd 並觸發 onChange', () => {
      let emittedValue: string | null | undefined;
      component.registerOnChange((val) => (emittedValue = val));

      const newDate = new Date(2024, 11, 25); // 2024-12-25
      component.onDateChange(newDate);

      expect(emittedValue).toBe('2024-12-25');
    });

    it('狀態禁用 (setDisabledState) 時，應鎖定或解鎖內部 formControl', () => {
      component.setDisabledState(true);
      expect(component.isDisabled()).toBe(true);
      expect(component.formControl.disabled).toBe(true);

      component.setDisabledState(false);
      expect(component.isDisabled()).toBe(false);
      expect(component.formControl.enabled).toBe(true);
    });
  });
});
