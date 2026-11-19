import { ChangeDetectionStrategy, Component, forwardRef, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  ControlValueAccessor,
  FormControl,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ReactiveFormsModule,
  ValidationErrors,
  Validator,
} from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { DatePicker } from 'primeng/datepicker';

/**
 * 時間輸入元件 (Input Time Component)
 *
 * 以 PrimeNG DatePicker 的時間模式實作 `ControlValueAccessor`，表單值為 24 小時制字串 `HH:mm`（未選為 `null`）。
 * 可直接輸入任意時間，或點時鐘圖示開啟面板，以「時」「分」的上下箭頭調整。
 * 輸入無法解析時保留使用者打的文字，表單值為 `null` 並帶 `{ time: true }` 錯誤。
 *
 * @example
 * ```html
 * <app-input-time formControlName="apptTime"></app-input-time>
 *
 * <!-- 分鐘箭頭每次加減 15 分 -->
 * <app-input-time formControlName="apptTime" [stepMinute]="15"></app-input-time>
 * ```
 *
 * ```typescript
 * apptTime: [null as string | null, Validators.required], // 值如 '10:30'
 * ```
 */
@Component({
  selector: 'app-input-time',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePicker, MatIconModule, ReactiveFormsModule],
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => InputTimeComponent), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => InputTimeComponent), multi: true },
  ],
  template: `
    <div class="time-container" [class.disabled]="isDisabled()" (input)="onRawInput($event)">
      <p-datepicker
        class="time-picker"
        [formControl]="formControl"
        [timeOnly]="true"
        [keepInvalid]="true"
        [stepMinute]="stepMinute()"
        [showClear]="true"
        [showIcon]="true"
        iconDisplay="button"
        appendTo="body"
        (onBlur)="onTouched()"
      >
        <ng-template #clearicon>
          <button type="button" class="clear-btn" title="清除" aria-label="清除"><mat-icon>close</mat-icon></button>
        </ng-template>
        <ng-template #triggericon><mat-icon>schedule</mat-icon></ng-template>
      </p-datepicker>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        height: 100%;
        width: 100%;
      }

      .time-container {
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
        }
      }

      .time-picker {
        flex: 1;
        min-width: 0;
      }

      /* 外觀對齊 app-input-date：外框由 .time-container 負責，PrimeNG 內部元素去框、排成一列 */
      .time-picker ::ng-deep {
        .p-datepicker {
          display: flex;
          width: 100%;
          height: 100%;
        }

        .p-datepicker-input {
          flex: 1;
          min-width: 0;
          height: 100%;
          padding: 0 8px;
          border: none;
          border-radius: 0;
          box-shadow: none;
          background: transparent;
          color: var(--k-input-text-color);
          font: inherit;
        }

        .p-datepicker-input:disabled {
          color: var(--k-input-disabled-text-color);
          cursor: not-allowed;
        }

        .p-datepicker-clear-icon {
          position: static;
          margin: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 32px;
          height: 100%;
          flex-shrink: 0;
          color: var(--k-color-icon-muted);
        }

        .clear-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          height: 100%;
          padding: 0;
          border: none;
          background: transparent;
          color: inherit;
          cursor: pointer;
        }

        .p-datepicker-dropdown {
          width: 40px;
          height: 100%;
          flex-shrink: 0;
          border: none;
          border-left: 1px solid var(--k-input-btn-border-color);
          border-radius: 0;
          background: var(--k-input-btn-bg);
          color: var(--k-color-icon);
        }

        mat-icon {
          font-size: 20px;
          width: 20px;
          height: 20px;
        }
      }
    `,
  ],
})
export class InputTimeComponent implements ControlValueAccessor, Validator {
  /** 分鐘上下箭頭每次加減的分鐘數 */
  stepMinute = input<number>(5);

  /** keepInvalid 下，無法解析的輸入會以原字串寫入 */
  formControl = new FormControl<Date | string | null>(null);
  isDisabled = signal(false);

  private onChange: (value: string | null) => void = () => {
    /* 尚未綁定表單時不做事，由 registerOnChange 覆寫 */
  };
  onTouched: () => void = () => {
    /* 尚未綁定表單時不做事，由 registerOnTouched 覆寫 */
  };

  constructor() {
    this.formControl.valueChanges.pipe(takeUntilDestroyed()).subscribe((date) => this.onChange(toTimeString(date)));
  }

  /** 輸入框有文字但無法解析（keepInvalid 下 PrimeNG 回傳原字串）時為錯誤；空白不算錯 */
  validate(): ValidationErrors | null {
    const value: unknown = this.formControl.value;
    return typeof value === 'string' && value.trim() ? { time: true } : null;
  }

  /**
   * PrimeNG 只處理 keydown 之後的 input 事件，滑鼠貼上、拖放、輸入法等沒有 keydown 的輸入會被忽略。
   * 在 PrimeNG 處理完後（事件冒泡到外框）以畫面文字對齊表單值；一般打字時兩者已一致，不做事。
   */
  onRawInput(event: Event): void {
    const text = (event.target as HTMLInputElement).value.trim();
    const current = this.formControl.value;
    if (!text) {
      if (current !== null) this.formControl.setValue(null);
      return;
    }
    const parsed = parseTimeText(text);
    if (parsed) {
      if (toTimeString(current instanceof Date ? current : null) !== toTimeString(parsed))
        this.formControl.setValue(parsed);
    } else if (current !== text) {
      this.formControl.setValue(text);
    }
  }

  writeValue(value: string | null): void {
    this.formControl.setValue(toDate(value), { emitEvent: false });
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
      this.formControl.disable({ emitEvent: false });
    } else {
      this.formControl.enable({ emitEvent: false });
    }
  }
}

/** Date → "HH:mm"；null、無效日期或無法解析的原字串回 null */
function toTimeString(date: Date | string | null): string | null {
  if (!(date instanceof Date) || isNaN(date.getTime())) return null;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** 使用者輸入的 "H:m"～"HH:mm" → 當天該時刻的 Date；超出範圍或格式不符回 null */
function parseTimeText(text: string): Date | null {
  const match = text.match(/^(\d{1,2}):(\d{1,2})$/);
  if (!match) return null;
  const [h, m] = [Number(match[1]), Number(match[2])];
  if (h > 23 || m > 59) return null;
  const date = new Date();
  date.setHours(h, m, 0, 0);
  return date;
}

/** "HH:mm" → 當天該時刻的 Date；格式不符回 null */
function toDate(value: string | null): Date | null {
  const match = value?.match(/^(\d{2}):(\d{2})/);
  if (!match) return null;
  const date = new Date();
  date.setHours(Number(match[1]), Number(match[2]), 0, 0);
  return date;
}
