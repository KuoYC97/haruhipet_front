import { Component, input, forwardRef, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatSelectModule } from '@angular/material/select';
import { ControlValueAccessor, FormControl, ReactiveFormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';

/**
 * 下拉選單輸入元件 (Input Select Component)
 *
 * 負責包裝 Angular Material 的 `mat-select` 元件，提供簡化的下拉單選功能。
 * 支援選單項目自定義、清除預設值按鈕、禁用狀態、以及自訂物件比對邏輯（`compareWith`）。
 *
 * @example
 * ```html
 * <!-- 基礎下拉選單綁定 -->
 * <app-input-select
 *   [options]="genderOptions"
 *   placeholder="請選擇性別"
 *   [formControl]="genderControl">
 * </app-input-select>
 *
 * <!-- 隱藏清除選項，或自訂清除選項的文字 -->
 * <app-input-select
 *   [options]="genderOptions"
 *   [isShowClear]="true"
 *   clearLabel="-- 不指定 --"
 *   [formControl]="genderControl">
 * </app-input-select>
 * ```
 *
 * ```typescript
 * // options 資料格式
 * this.genderOptions = [
 *   { label: '男', value: 'M' },
 *   { label: '女', value: 'F' }
 * ];
 * ```
 */
@Component({
  selector: 'app-input-select',
  standalone: true,
  imports: [MatSelectModule, ReactiveFormsModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => InputSelectComponent),
      multi: true,
    },
  ],
  template: `
    <mat-select
      class="select-base"
      [class]="selectClass()"
      [formControl]="formControl"
      [placeholder]="placeholder()"
      [compareWith]="compareFn"
      (blur)="onTouched()"
    >
      @if (isShowClear()) {
        <mat-option [value]="null">{{ clearLabel() }}</mat-option>
      }
      @for (option of options(); track $index) {
        <mat-option [value]="option.value">
          {{ option.label }}
        </mat-option>
      }
    </mat-select>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        height: 100%;
      }

      .select-base {
        height: var(--k-input-height) !important;
        width: 100% !important;
        padding: 0 8px;
        border: 1px solid var(--k-input-border-color) !important;
        border-radius: var(--k-input-border-radius);
        transition: all 0.2s;
        display: flex;
        align-items: center;
        box-sizing: border-box;

        &:focus,
        &:focus-within {
          outline: none;
          border-color: var(--k-input-focus-color) !important;
          box-shadow: 0 0 0 3px var(--k-input-focus-shadow);
        }

        &.mat-mdc-select-disabled {
          background: var(--k-input-disabled-bg);
          cursor: not-allowed;
          pointer-events: none;
          opacity: 1;
        }
      }

      :host ::ng-deep .mat-mdc-select-disabled .mat-mdc-select-value-text {
        color: var(--k-input-disabled-text-color) !important;
      }
    `,
  ],
})
export class InputSelectComponent implements ControlValueAccessor {
  private destroyRef = inject(DestroyRef);

  isShowClear = input<boolean>(true);
  options = input<SelectOption[]>([]);
  selectClass = input<string>('');
  placeholder = input<string>('');
  clearLabel = input<string>('--');

  formControl = new FormControl();

  compareFn = (c1: unknown, c2: unknown): boolean => {
    if (c1 && c2 && typeof c1 === 'object' && typeof c2 === 'object') {
      const o1 = c1 as Record<string, unknown>;
      const o2 = c2 as Record<string, unknown>;
      if (o1['value'] !== undefined && o2['value'] !== undefined) return o1['value'] === o2['value'];
      if (o1['id'] !== undefined && o2['id'] !== undefined) return o1['id'] === o2['id'];
    }
    return c1 === c2;
  };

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

export interface SelectOption {
  label: string | null;
  value: unknown;
}
