import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InputSelectComponent, SelectOption } from './input-select';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { ReactiveFormsModule } from '@angular/forms';

describe('InputSelectComponent', () => {
  let component: InputSelectComponent;
  let fixture: ComponentFixture<InputSelectComponent>;

  const dummyOptions: SelectOption[] = [
    { label: '台北市', value: 'TPE' },
    { label: '台中市', value: 'TXG' },
    { label: '高雄市', value: 'KHH' },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InputSelectComponent, NoopAnimationsModule, ReactiveFormsModule],
    }).compileComponents();

    fixture = TestBed.createComponent(InputSelectComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('options', dummyOptions);
    fixture.detectChanges();
  });

  it('應該成功建立元件', () => {
    expect(component).toBeTruthy();
  });

  describe('ControlValueAccessor 表單資料流整合', () => {
    it('外部寫入 writeValue 時應正確設定內部 formControl 的值', () => {
      component.writeValue('TXG');
      fixture.detectChanges();
      expect(component.formControl.value).toBe('TXG');
    });

    it('內部值改變時應向外觸發 onChange', () => {
      const spyOnChange = jest.fn();
      component.registerOnChange(spyOnChange);

      component.formControl.setValue('KHH');
      fixture.detectChanges();

      expect(spyOnChange).toHaveBeenCalledWith('KHH');
    });

    it('設定禁用狀態時應正確啟用或停用內部 formControl', () => {
      component.setDisabledState(true);
      fixture.detectChanges();
      expect(component.formControl.disabled).toBe(true);

      component.setDisabledState(false);
      fixture.detectChanges();
      expect(component.formControl.disabled).toBe(false);
    });
  });

  describe('比對函數 (compareFn) 物件比對測試', () => {
    it('應該支持純文字/純數值的直接比對', () => {
      expect(component.compareFn('A', 'A')).toBe(true);
      expect(component.compareFn('A', 'B')).toBe(false);
    });

    it('如果物件擁有 value 屬性，應該使用 value 屬性進行比對', () => {
      const o1 = { label: '選單一', value: 101 };
      const o2 = { label: '選單一複刻', value: 101 };
      const o3 = { label: '選單二', value: 102 };

      expect(component.compareFn(o1, o2)).toBe(true);
      expect(component.compareFn(o1, o3)).toBe(false);
    });

    it('如果物件擁有 id 屬性，應該使用 id 屬性進行比對', () => {
      const o1 = { name: '會員張三', id: 'UUID-001' };
      const o2 = { name: '更新後的張三', id: 'UUID-001' };
      const o3 = { name: '會員李四', id: 'UUID-002' };

      expect(component.compareFn(o1, o2)).toBe(true);
      expect(component.compareFn(o1, o3)).toBe(false);
    });
  });

  describe('清除預設選項邏輯', () => {
    it('當 isShowClear 預設為 true 時，應顯示清空选项，其值為 null', () => {
      expect(component.isShowClear()).toBe(true);
      // 清除標記的 placeholder/clearLabel 預設為 '--'
      expect(component.clearLabel()).toBe('--');
    });
  });
});
