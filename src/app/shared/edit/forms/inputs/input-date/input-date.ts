import { Component, forwardRef, input, signal } from '@angular/core';
import { formatDate } from '@angular/common';
import { ControlValueAccessor, FormControl, ReactiveFormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import {
  MatDatepicker,
  MatDatepickerInput,
  MatDatepickerToggle,
  MatDatepickerToggleIcon,
} from '@angular/material/datepicker';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';

/**
 * 日期輸入元件 (Input Date Component)
 *
 * 負責處理日期的選擇與顯示，實作了 `ControlValueAccessor`，可無縫與 Angular 響應式表單 (Reactive Forms) 結合。
 * 內部自動處理 Date 物件與字串間的轉換。
 *
 * @example
 * ```html
 * <!-- 在元件中的使用方式 -->
 * <app-input-date [formControl]="dateControl"></app-input-date>
 * ```
 *
 * ```typescript
 * // 在 Component 的 FormControl 設定 (格式強制為 yyyy-MM-dd)
 * this.dateControl = new FormControl<string | null>('2024-01-01');
 * ```
 *
 * @example
 * ```html
 * <!-- 限制可選日期範圍：max 之後的日期在日曆上不可選（例：生日不得大於今日） -->
 * <app-input-date formControlName="birthday" [max]="today"></app-input-date>
 * ```
 * ```typescript
 * today = new Date();
 * ```
 */
@Component({
  selector: 'app-input-date',
  standalone: true,
  imports: [
    MatDatepicker,
    MatDatepickerInput,
    MatDatepickerToggle,
    MatDatepickerToggleIcon,
    MatInputModule,
    MatFormFieldModule,
    MatIconModule,
    MatButtonModule,
    ReactiveFormsModule,
  ],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => InputDateComponent),
      multi: true,
    },
  ],
  template: `
    <div class="date-container" [class.disabled]="isDisabled()">
      <input
        type="text"
        class="date-text"
        [matDatepicker]="picker"
        [max]="max()"
        [formControl]="formControl"
        (dateChange)="onDateChange($event.value)"
        (blur)="onTouched()"
        (click)="picker.open()"
        readonly
      />

      @if (formControl.value && !isDisabled()) {
        <button type="button" mat-icon-button class="action-btn clear-btn" title="清除" (click)="clearValue($event)">
          <mat-icon>close</mat-icon>
        </button>
      }

      <mat-datepicker-toggle class="action-btn open-btn" [for]="picker">
        <mat-icon matDatepickerToggleIcon>calendar_month</mat-icon>
      </mat-datepicker-toggle>
      <mat-datepicker #picker panelClass="k-input-date-panel"></mat-datepicker>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        height: 100%;
        width: 100%;

        /* 集中管理內部自訂尺寸與背景 */
        --date-btn-bg: var(--k-input-btn-bg);
        --date-btn-border-color: var(--k-input-btn-border-color);
        --date-clear-btn-width: 32px;
        --date-open-btn-width: 40px;
      }

      .date-container {
        display: flex;
        width: 100%;
        height: var(--k-input-height);
        box-sizing: border-box;
        border: 1px solid var(--k-input-border-color);
        border-radius: var(--k-input-border-radius);
        overflow: hidden;
        transition: all 0.2s;

        &:focus-within:not(.disabled) {
          border-color: var(--k-input-focus-color);
          box-shadow: 0 0 0 3px var(--k-input-focus-shadow);
        }

        &.disabled {
          background: var(--k-input-disabled-bg);
          cursor: not-allowed;

          input {
            cursor: not-allowed;
            color: var(--k-input-disabled-text-color);
          }
        }

        .date-text {
          flex: 1;
          min-width: 0;
          height: 100%;
          padding: 0 8px;
          outline: none;
          background: transparent;
          cursor: pointer;
          color: var(--k-input-text-color);
        }

        .action-btn {
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          border-radius: 0;
          transition: background-color 0.2s;
          --mat-icon-color: var(--k-color-icon);

          ::ng-deep .mat-mdc-button-persistent-ripple,
          ::ng-deep .mat-mdc-button-ripple {
            border-radius: 0;
          }

          mat-icon {
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 20px;
          }
        }

        .clear-btn {
          width: var(--date-clear-btn-width);
          --mat-icon-color: var(--k-color-icon-muted);
        }

        .open-btn {
          width: var(--date-open-btn-width);
          background: var(--date-btn-bg);
          border-left: 1px solid var(--date-btn-border-color);
        }
      }
    `,
  ],
})
export class InputDateComponent implements ControlValueAccessor {
  /** 可選的最大日期（含當日）；null 表示不限制 */
  max = input<Date | null>(null);
  formControl = new FormControl<Date | null>(null);
  isDisabled = signal(false);

  onChange: (value: string | null) => void = () => {
    /* 尚未綁定表單時不做事，由 registerOnChange 覆寫 */
  };
  onTouched: () => void = () => {
    /* 尚未綁定表單時不做事，由 registerOnTouched 覆寫 */
  };

  onDateChange(date: Date | null): void {
    const formatted = date ? formatDate(date, 'yyyy-MM-dd', 'en-US') : null;
    this.onChange(formatted);
  }

  clearValue(event: MouseEvent): void {
    event.stopPropagation();
    this.formControl.setValue(null);
    this.onChange(null);
  }

  writeValue(value: string | null): void {
    if (!value) {
      this.formControl.setValue(null, { emitEvent: false });
      return;
    }

    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(value)) {
      console.warn(`[app-input-date] writeValue 收到非預期格式：${value}，應為 'yyyy-MM-dd'`);
      this.formControl.setValue(null, { emitEvent: false });
      return;
    }

    const [y, m, d] = value.split('-').map(Number);
    const dateValue = new Date(y, m - 1, d);
    this.formControl.setValue(dateValue, { emitEvent: false });
  }

  registerOnChange(fn: (value: string | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.isDisabled.set(isDisabled);

    if (isDisabled) {
      this.formControl.disable();
    } else {
      this.formControl.enable();
    }
  }
}
