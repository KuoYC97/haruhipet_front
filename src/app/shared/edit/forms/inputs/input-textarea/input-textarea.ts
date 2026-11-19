import { ChangeDetectionStrategy, Component, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

/**
 * 多行文字輸入元件 (Input Textarea Component)
 *
 * 負責封裝 `<textarea>` 並實作 `ControlValueAccessor`，可無縫與 Angular 響應式表單結合。
 * 支援行數、placeholder、最大長度設定；外觀高度由 `rows` 控制，
 * 不在元件內寫死 height，讓外層 `app-form-field` 決定佈局。
 *
 * ### Inputs
 * - `rows`（number，預設 4）：顯示的列數，控制 textarea 高度
 * - `placeholder`（string | null，預設 null）：佔位提示文字
 * - `maxLength`（number | null，預設 null）：最大輸入字元數，null 表示不限制；
 *   超過上限後鍵盤輸入會被瀏覽器原生阻擋（對應 HTML `maxlength` 屬性）
 *
 * @example
 * ```html
 * <!-- 基礎備註欄位，5 列高，限制 200 字 -->
 * <app-form-field title="備註" [width]="90" [isFixedHeight]="false">
 *   <app-input-textarea
 *     [rows]="5"
 *     [maxLength]="200"
 *     placeholder="請輸入備註..."
 *     formControlName="rmk">
 *   </app-input-textarea>
 * </app-form-field>
 * ```
 *
 * ```typescript
 * // FormGroup 設定
 * this.form = this.fb.group({
 *   rmk: [null as string | null],
 * });
 * ```
 */
@Component({
  selector: 'app-input-textarea',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => InputTextareaComponent),
      multi: true,
    },
  ],
  template: `
    <textarea
      class="k-input textarea-base"
      [rows]="rows()"
      [placeholder]="placeholder() ?? ''"
      [attr.maxlength]="maxLength()"
      [disabled]="isDisabled()"
      [value]="value()"
      (input)="onInput($event)"
      (blur)="onTouched()"
    ></textarea>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        height: 100%;
      }

      .textarea-base {
        height: auto;
        padding: 8px;
        resize: none;
        line-height: 1.5;
      }
    `,
  ],
})
export class InputTextareaComponent implements ControlValueAccessor {
  rows = input<number>(4);
  placeholder = input<string | null>(null);
  maxLength = input<number | null>(null);

  value = signal<string>('');
  isDisabled = signal<boolean>(false);

  onChange: (value: string | null) => void = () => {
    /* 尚未綁定表單時不做事，由 registerOnChange 覆寫 */
  };
  onTouched: () => void = () => {
    /* 尚未綁定表單時不做事，由 registerOnTouched 覆寫 */
  };

  onInput(event: Event): void {
    const val = (event.target as HTMLTextAreaElement).value;
    this.value.set(val);
    this.onChange(val || null);
  }

  writeValue(value: string | null): void {
    this.value.set(value ?? '');
  }

  registerOnChange(fn: (value: string | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.isDisabled.set(isDisabled);
  }
}
