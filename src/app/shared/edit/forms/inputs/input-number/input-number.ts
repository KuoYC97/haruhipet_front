import { Component, forwardRef, input, signal, ElementRef, ViewChild, computed } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR, ReactiveFormsModule } from '@angular/forms';
import { formatAmount } from '../../../../pipes/amount/amount';

/**
 * 數字/金額/電話輸入元件 (Input Number Component)
 *
 * 負責處理各種類型數字輸入的格式化與過濾，支援：
 * 1. 純數字模式 (`mode="num"`)
 * 2. 金額格式化（千分位）模式 (`mode="amt"`)
 * 3. 電話號碼（允許數字、減號、括號）模式 (`mode="tel"`)
 *
 * 亦支援最大值、最小值、長度限制、小數點位數限制及 ControlValueAccessor 響應式表單綁定。
 *
 * @example
 * ```html
 * <!-- 金額模式 (帶有小數點兩位、千分位格式化且綁定為 Number 型別) -->
 * <app-input-number
 *   mode="amt"
 *   [isDecimal]="true"
 *   [decimalPlaces]="2"
 *   [isNumber]="true"
 *   [formControl]="amountControl">
 * </app-input-number>
 * ```
 *
 * @example
 * ```html
 * <!-- 電話模式 -->
 * <app-input-number
 *   mode="tel"
 *   [maxLength]="12"
 *   [formControl]="phoneControl">
 * </app-input-number>
 * ```
 *
 * @example
 * ```html
 * <!-- 一般數字模式 (限制最大值與最小值) -->
 * <app-input-number
 *   mode="num"
 *   [min]="0"
 *   [max]="100"
 *   [formControl]="percentageControl">
 * </app-input-number>
 * ```
 */
@Component({
  selector: 'app-input-number',
  standalone: true,
  imports: [ReactiveFormsModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => InputNumberComponent),
      multi: true,
    },
  ],
  template: `
    <input
      #inputElement
      type="text"
      class="k-input"
      [value]="displayValue()"
      [placeholder]="placeholder() || ''"
      [disabled]="isDisabled()"
      (focus)="onFocus()"
      (blur)="onBlur()"
      (input)="onInput($event)"
      [attr.inputmode]="inputMode()"
      [style.text-align]="mode() !== 'tel' ? 'right' : 'left'"
    />
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        height: 100%;
      }
    `,
  ],
})
export class InputNumberComponent implements ControlValueAccessor {
  mode = input<'amt' | 'tel' | 'num'>('num');
  placeholder = input<string | null>(null);
  isDecimal = input<boolean>(false);
  decimalPlaces = input<number>(2);
  isNegative = input<boolean>(false);
  isNumber = input<boolean>(false);
  min = input<number | null>(null);
  max = input<number | null>(null);
  maxLength = input<number | null>(null);

  @ViewChild('inputElement') inputElement!: ElementRef<HTMLInputElement>;

  rawValue = signal<string>('');
  isFocused = signal<boolean>(false);
  isDisabled = signal<boolean>(false);

  displayValue = computed(() => {
    if (this.isFocused()) {
      return this.rawValue();
    }
    return this.getFormattedValue(this.rawValue());
  });

  inputMode = computed(() => (this.isDecimal() ? 'decimal' : 'numeric'));

  onChange: (value: string | number | null) => void = () => {
    /* 尚未綁定表單時不做事，由 registerOnChange 覆寫 */
  };
  onTouched: () => void = () => {
    /* 尚未綁定表單時不做事，由 registerOnTouched 覆寫 */
  };

  onInput(event: Event) {
    const inputEl = event.target as HTMLInputElement;
    const initValue = inputEl.value;
    const selectionStart = inputEl.selectionStart;

    let val = initValue;

    if (this.mode() === 'tel') {
      val = val.replace(/[^0-9\-()]/g, '');
    } else {
      const allowed = `0-9${this.isNegative() ? '-' : ''}${this.isDecimal() ? '.' : ''}`;
      const regex = new RegExp(`[^${allowed}]`, 'g');
      val = val.replace(regex, '');

      if (this.isNegative()) {
        const isNegativeSign = val.startsWith('-');
        val = val.replace(/-/g, '');
        if (isNegativeSign) val = '-' + val;
      }

      if (this.isDecimal()) {
        const parts = val.split('.');
        if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
      } else {
        val = val.replace(/\./g, '');
      }

      // 去除前置零：'056' → '56'，'05.6' → '5.6'，但保留 '0' 和 '0.5'
      val = val.replace(/^(-?)0+([0-9])/, '$1$2');
    }

    const maxLength = this.maxLength();
    if (maxLength !== null && val.length > maxLength) {
      val = val.substring(0, maxLength);
    }

    if (val !== initValue) {
      inputEl.value = val;
      // 被濾掉的多半是游標前剛打的字元，游標往前移同樣字數，避免往後跳一格
      const cursor = Math.max(0, (selectionStart ?? val.length) - (initValue.length - val.length));
      inputEl.setSelectionRange(cursor, cursor);
    }

    this.rawValue.set(val);
    this.emitChange(val);
  }

  onFocus() {
    this.isFocused.set(true);
  }

  onBlur() {
    this.isFocused.set(false);
    this.onTouched();
    this.formatValue();
  }

  private formatValue() {
    const currentRaw = this.rawValue();

    // 空白一律維持空值：選填金額（訂單明細未定價、品種加費）不可被補成 0；必填由 Validators.required 把關
    if (!currentRaw || currentRaw === '-' || currentRaw === '.') {
      this.clearAll();
      return;
    }

    if (this.mode() === 'tel') {
      return;
    }

    const parsed = parseFloat(currentRaw);
    if (!isNaN(parsed)) {
      const num = this.clamp(parsed);
      const finalStr = this.isDecimal() ? num.toFixed(this.decimalPlaces()) : num.toString();
      this.rawValue.set(finalStr);
      this.emitChange(finalStr);
    } else {
      this.clearAll();
    }
  }

  writeValue(value: string | number | null | undefined): void {
    const val = value !== null && value !== undefined ? value.toString() : '';
    this.rawValue.set(val);
  }

  registerOnChange(fn: (value: string | number | null) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.isDisabled.set(isDisabled);
  }

  private getFormattedValue(val: string): string {
    if (!val || val === '-' || val === '.') return '';
    if (this.mode() === 'tel') return val;

    // 顯示實際的值，不夾進 min/max：夾限只在失焦時寫回表單，否則畫面與送出的值不一致
    const parsed = parseFloat(val);
    if (isNaN(parsed)) return '';

    const num = this.isDecimal() ? parsed : Math.floor(parsed);
    if (this.mode() === 'amt') return formatAmount(num, this.isDecimal() ? this.decimalPlaces() : 0);
    return this.isDecimal() ? num.toFixed(this.decimalPlaces()) : num.toString();
  }

  private clamp(num: number): number {
    const max = this.max();
    const min = this.min();
    if (max !== null && num > max) return max;
    if (min !== null && num < min) return min;
    return num;
  }

  private emitChange(val: string) {
    if (this.isNumber()) {
      if (!val || val === '-' || val === '.') {
        this.onChange(null);
        return;
      }
      const num = parseFloat(val);
      this.onChange(isNaN(num) ? null : num);
    } else {
      this.onChange(val || null);
    }
  }

  private clearAll() {
    this.rawValue.set('');
    this.emitChange('');
  }
}
