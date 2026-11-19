import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, forwardRef, inject, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ControlValueAccessor, FormControl, ReactiveFormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { MatRadioModule } from '@angular/material/radio';

/**
 * 單選按鈕群組元件 (Input Radio Component)
 *
 * 負責包裝 Angular Material 的 `mat-radio-group` 元件，提供動態選項的單選功能。
 * 排列方式固定為 flex 橫向撐滿（display: flex; align-items: center; width: 100%），
 * 不開放外部傳 class 調整；每個選項的寬度統一由 `itemWidth` 控制佔比。
 *
 * ### Inputs
 * - `options`（RadioOption[]，預設 []）：選項陣列，每項需包含 `label`（顯示文字）與 `value`（回傳值）
 * - `itemWidth`（number，預設 25）：每個 `mat-radio-button` 的寬度百分比
 * - `color`（'primary' | 'accent' | 'warn' | undefined，預設 'primary'）：套用到每個 `mat-radio-button` 的 Material 色彩主題
 * - `clearable`（boolean，預設 false）：true 時再點一次已選項目會清空，表單值為 `null`（用於非必填的單選，如造型部位）
 *
 * @example
 * ```html
 * <!-- 預設 itemWidth（25%），4個選項以內常見排法 -->
 * <app-form-field title="性別" [width]="45">
 *   <app-input-radio
 *     [options]="sexOptions()"
 *     formControlName="sex">
 *   </app-input-radio>
 * </app-form-field>
 *
 * <!-- 自訂 itemWidth，只有2個選項時可撐滿至各佔一半 -->
 * <app-form-field title="狀態" [width]="45">
 *   <app-input-radio
 *     [options]="statusOptions()"
 *     [itemWidth]="50"
 *     formControlName="status">
 *   </app-input-radio>
 * </app-form-field>
 *
 * <!-- 非必填的單選：再點一次已選項目可取消 -->
 * <app-form-field title="腳型" [width]="90">
 *   <app-input-radio [options]="footOptions()" [clearable]="true" formControlName="foot"></app-input-radio>
 * </app-form-field>
 * ```
 *
 * ```typescript
 * // options 資料格式
 * statusOptions = signal<RadioOption[]>([
 *   { label: '啟用', value: '1' },
 *   { label: '禁用', value: '0' },
 * ]);
 * ```
 */
@Component({
  selector: 'app-input-radio',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatRadioModule, ReactiveFormsModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => InputRadioComponent),
      multi: true,
    },
  ],
  template: `
    <mat-radio-group [formControl]="formControl" (focusout)="onFocusOut($event)">
      @for (option of options(); track $index) {
        <mat-radio-button
          [value]="option.value"
          [color]="color()"
          [style.width.%]="itemWidth()"
          (click)="onOptionClick(option.value)"
        >
          {{ option.label }}
        </mat-radio-button>
      }
    </mat-radio-group>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        height: 100%;
      }

      mat-radio-group {
        display: flex;
        align-items: center;
        width: 100%;
        height: 100%;
        overflow: hidden;
      }

      :host ::ng-deep .mat-mdc-radio-button {
        height: 100%;
        display: flex;
        align-items: center;
      }

      :host ::ng-deep .mdc-form-field {
        height: 100%;
      }
    `,
  ],
})
export class InputRadioComponent implements ControlValueAccessor {
  private destroyRef = inject(DestroyRef);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);

  options = input<RadioOption[]>([]);
  itemWidth = input<number>(25);
  color = input<'primary' | 'accent' | 'warn' | undefined>('primary');
  /** true 時再點一次已選項目會清空（值為 null） */
  clearable = input<boolean>(false);

  formControl = new FormControl();

  onChange: (value: unknown) => void = () => {
    /* 尚未綁定表單時不做事，由 registerOnChange 覆寫 */
  };
  onTouched: () => void = () => {
    /* 尚未綁定表單時不做事，由 registerOnTouched 覆寫 */
  };

  constructor() {
    this.formControl.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((val) => {
      this.onChange(val);
    });
  }

  /** 焦點移到群組外才算離開（群組內切換選項不算）；mat-radio-group 本身不發 blur */
  onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (next instanceof Node && this.host.nativeElement.contains(next)) return;
    this.onTouched();
  }

  onOptionClick(value: unknown): void {
    if (!this.clearable() || this.formControl.disabled) return;
    if (this.formControl.value === value) this.formControl.setValue(null);
  }

  writeValue(value: unknown): void {
    this.formControl.setValue(value, { emitEvent: false });
  }

  registerOnChange(fn: (value: unknown) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    if (isDisabled) {
      this.formControl.disable({ emitEvent: false });
    } else {
      this.formControl.enable({ emitEvent: false });
    }
  }
}

export interface RadioOption {
  label: string;
  value: unknown;
}
