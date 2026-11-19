import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InputNumberComponent } from './input-number';
import { ReactiveFormsModule } from '@angular/forms';

describe('InputNumberComponent', () => {
  let component: InputNumberComponent;
  let fixture: ComponentFixture<InputNumberComponent>;
  let inputElement: HTMLInputElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InputNumberComponent, ReactiveFormsModule],
    }).compileComponents();

    fixture = TestBed.createComponent(InputNumberComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    inputElement = fixture.nativeElement.querySelector('input');
  });

  it('應該成功建立元件', () => {
    expect(component).toBeTruthy();
  });

  describe('輸入過濾測試 (onInput)', () => {
    it('純數字模式下，輸入非數字字元應被過濾', () => {
      fixture.componentRef.setInput('mode', 'num');
      fixture.detectChanges();

      inputElement.value = '123abc456';
      inputElement.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      expect(component.rawValue()).toBe('123456');
      expect(inputElement.value).toBe('123456');
    });

    it('電話模式下，應允許數字、減號與括號', () => {
      fixture.componentRef.setInput('mode', 'tel');
      fixture.detectChanges();

      inputElement.value = '(02)-1234-5678#abc';
      inputElement.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      expect(component.rawValue()).toBe('(02)-1234-5678');
      expect(inputElement.value).toBe('(02)-1234-5678');
    });

    it('支援負數輸入時，負號應被保留在最前面', () => {
      fixture.componentRef.setInput('mode', 'num');
      fixture.componentRef.setInput('isNegative', true);
      fixture.detectChanges();

      inputElement.value = '-12a34';
      inputElement.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      expect(component.rawValue()).toBe('-1234');
    });

    it('支援小數輸入時，只能輸入一個小數點', () => {
      fixture.componentRef.setInput('mode', 'num');
      fixture.componentRef.setInput('isDecimal', true);
      fixture.detectChanges();

      inputElement.value = '12.3.4';
      inputElement.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      expect(component.rawValue()).toBe('12.34');
    });

    it('應限制輸入的最大長度', () => {
      fixture.componentRef.setInput('mode', 'num');
      fixture.componentRef.setInput('maxLength', 5);
      fixture.detectChanges();

      inputElement.value = '123456789';
      inputElement.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      expect(component.rawValue()).toBe('12345');
    });
  });

  describe('失去焦點焦點格式化與邊界防禦 (onBlur)', () => {
    it('在 amt 金額模式下，失去焦點應補齊小數位數與千分位', () => {
      fixture.componentRef.setInput('mode', 'amt');
      fixture.componentRef.setInput('isDecimal', true);
      fixture.componentRef.setInput('decimalPlaces', 2);
      fixture.detectChanges();

      // 模擬輸入
      inputElement.value = '10000';
      inputElement.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      // 模擬 Focus 狀態時的 displayValue 不應有千分位與強制小數
      inputElement.dispatchEvent(new Event('focus'));
      fixture.detectChanges();
      expect(inputElement.value).toBe('10000');

      // 模擬失去焦點
      inputElement.dispatchEvent(new Event('blur'));
      fixture.detectChanges();

      expect(component.rawValue()).toBe('10000.00');
      expect(inputElement.value).toBe('10,000.00'); // displayValue 會被格式化
    });

    it('amt 金額模式下清空後失去焦點，維持空值而非補 0（選填金額如未定價需能留空）', () => {
      const spyOnChange = jest.fn();
      component.registerOnChange(spyOnChange);
      fixture.componentRef.setInput('mode', 'amt');
      fixture.componentRef.setInput('isDecimal', true);
      fixture.componentRef.setInput('isNumber', true);
      fixture.detectChanges();

      inputElement.dispatchEvent(new Event('focus'));
      inputElement.dispatchEvent(new Event('blur'));
      fixture.detectChanges();

      expect(component.rawValue()).toBe('');
      expect(spyOnChange).toHaveBeenLastCalledWith(null);
      expect(inputElement.value).toBe('');
    });

    it('濾掉游標前的非法字元後，游標停在原本輸入的位置', () => {
      fixture.componentRef.setInput('mode', 'num');
      fixture.detectChanges();

      inputElement.value = '12a34';
      inputElement.setSelectionRange(3, 3);
      inputElement.dispatchEvent(new Event('input'));

      expect(inputElement.value).toBe('1234');
      expect(inputElement.selectionStart).toBe(2);
    });

    it('當輸入值超出 max 上限時，應下修至 max', () => {
      fixture.componentRef.setInput('mode', 'num');
      fixture.componentRef.setInput('max', 100);
      fixture.detectChanges();

      inputElement.value = '150';
      inputElement.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      inputElement.dispatchEvent(new Event('blur'));
      fixture.detectChanges();

      expect(component.rawValue()).toBe('100');
    });

    it('當輸入值低於 min 下限時，應上調至 min', () => {
      fixture.componentRef.setInput('mode', 'num');
      fixture.componentRef.setInput('min', 10);
      fixture.detectChanges();

      inputElement.value = '5';
      inputElement.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      inputElement.dispatchEvent(new Event('blur'));
      fixture.detectChanges();

      expect(component.rawValue()).toBe('10');
    });
  });

  describe('未聚焦時的顯示格式', () => {
    function display(inputs: Record<string, unknown>, value: number | string): string {
      for (const [key, v] of Object.entries(inputs)) fixture.componentRef.setInput(key, v);
      component.writeValue(value);
      fixture.detectChanges();
      return component.displayValue();
    }

    it.each([
      [{ mode: 'amt' }, 1234567, '1,234,567'],
      [{ mode: 'amt' }, 1234.9, '1,234'],
      [{ mode: 'amt' }, -1234567, '-1,234,567'],
      [{ mode: 'amt', isDecimal: true }, 1234.5, '1,234.50'],
      [{ mode: 'amt', isDecimal: true }, -0.5, '-0.50'],
      [{ mode: 'amt', isDecimal: true, decimalPlaces: 1 }, 1234567.25, '1,234,567.3'],
      [{ mode: 'amt', isDecimal: true, decimalPlaces: 0 }, 999.4, '999'],
      [{ mode: 'num' }, 1234567, '1234567'],
      [{ mode: 'num', isDecimal: true }, 1234.5, '1234.50'],
      [{ mode: 'amt', max: 1000 }, 5000, '5,000'],
    ])('%j 寫入 %p 顯示為 %p', (inputs, value, expected) => {
      expect(display(inputs, value)).toBe(expected);
    });
  });

  describe('ControlValueAccessor 表單整合測試', () => {
    it('外部 writeValue 寫入時應正確呈現在畫面上', () => {
      component.writeValue(1234.56);
      fixture.detectChanges();
      expect(component.rawValue()).toBe('1234.56');
    });

    it('外部 writeValue 寫入 null 時應清空數值', () => {
      component.writeValue(null);
      fixture.detectChanges();
      expect(component.rawValue()).toBe('');
    });

    it('值變更時應正確向外觸發 onChange', () => {
      const spyOnChange = jest.fn();
      component.registerOnChange(spyOnChange);

      fixture.componentRef.setInput('mode', 'num');
      fixture.detectChanges();

      inputElement.value = '888';
      inputElement.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      expect(spyOnChange).toHaveBeenCalledWith('888');
    });

    it('在 isNumber 為 true 的金額模式下，onChange 應傳送 Number 型別而非字串', () => {
      const spyOnChange = jest.fn();
      component.registerOnChange(spyOnChange);

      fixture.componentRef.setInput('mode', 'amt');
      fixture.componentRef.setInput('isDecimal', true);
      fixture.componentRef.setInput('isNumber', true);
      fixture.detectChanges();

      inputElement.value = '1250.5';
      inputElement.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      expect(spyOnChange).toHaveBeenCalledWith(1250.5);
    });
  });
});
