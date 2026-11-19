import { ChangeDetectionStrategy, Component, ElementRef, forwardRef, inject, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { MatCheckboxModule } from '@angular/material/checkbox';

/**
 * 複選框群組元件 (Input Checkbox Component)
 *
 * 包裝 Angular Material 的 `mat-checkbox`，提供動態選項的複選功能，實作 `ControlValueAccessor`。
 * 表單值為勾選值的陣列（依 `options` 順序；未勾選為 `[]`），不在 `options` 內的既有值（如已停用的選項）保留在最後。
 * 排列方式為 flex 橫向、超出換行，每個選項寬度由 `itemWidth` 控制佔比。
 *
 * ### Inputs
 * - `options`（CheckboxOption[]，預設 []）：選項陣列，每項需包含 `label`（顯示文字）與 `value`（回傳值）
 * - `itemWidth`（number，預設 25）：每個 `mat-checkbox` 的寬度百分比
 * - `color`（'primary' | 'accent' | 'warn' | undefined，預設 'primary'）：Material 色彩主題
 * - `ariaLabel`（string，預設 ''）：群組的無障礙名稱，通常同 `app-form-field` 的 title
 *
 * @example
 * ```html
 * <app-form-field title="附加造型" [width]="90" [isFixedHeight]="false">
 *   <app-input-checkbox [options]="extraStyleOptions()" ariaLabel="附加造型" formControlName="extraStyles"></app-input-checkbox>
 * </app-form-field>
 * ```
 *
 * ```typescript
 * extraStyleOptions = signal<CheckboxOption[]>([
 *   { label: '綁蝴蝶結', value: 'pk-1' },
 *   { label: '修圓臉', value: 'pk-2' },
 * ]);
 * extraStyles: [[] as string[]], // 值如 ['pk-1', 'pk-2']
 * ```
 */
@Component({
  selector: 'app-input-checkbox',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatCheckboxModule],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => InputCheckboxComponent), multi: true }],
  template: `
    <div class="checkbox-group" role="group" [attr.aria-label]="ariaLabel()" (focusout)="onFocusOut($event)">
      @for (option of options(); track option.value) {
        <mat-checkbox
          [checked]="isChecked(option.value)"
          [disabled]="isDisabled()"
          [color]="color()"
          [style.width.%]="itemWidth()"
          (change)="toggle(option.value, $event.checked)"
        >
          {{ option.label }}
        </mat-checkbox>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        height: 100%;
      }

      .checkbox-group {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        width: 100%;
        min-height: 100%;
      }
    `,
  ],
})
export class InputCheckboxComponent implements ControlValueAccessor {
  options = input<CheckboxOption[]>([]);
  itemWidth = input<number>(25);
  color = input<'primary' | 'accent' | 'warn' | undefined>('primary');
  ariaLabel = input<string>('');

  private host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** 目前勾選的值 */
  selected = signal<CheckboxValue[]>([]);
  isDisabled = signal(false);

  private onChange: (value: CheckboxValue[]) => void = () => {
    /* 尚未綁定表單時不做事，由 registerOnChange 覆寫 */
  };
  onTouched: () => void = () => {
    /* 尚未綁定表單時不做事，由 registerOnTouched 覆寫 */
  };

  /** 焦點移到群組外才算離開（群組內切換勾選框不算） */
  onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (next instanceof Node && this.host.nativeElement.contains(next)) return;
    this.onTouched();
  }

  isChecked(value: CheckboxValue): boolean {
    return this.selected().includes(value);
  }

  /** 勾選結果依 options 順序排列；不在 options 內的既有值（如已停用的選項）保留在最後 */
  toggle(value: CheckboxValue, checked: boolean): void {
    const next = checked ? [...this.selected(), value] : this.selected().filter((v) => v !== value);
    const optionValues = this.options().map((option) => option.value);
    const ordered = [...optionValues.filter((v) => next.includes(v)), ...next.filter((v) => !optionValues.includes(v))];
    this.selected.set(ordered);
    this.onChange(ordered);
  }

  writeValue(value: CheckboxValue[] | null): void {
    this.selected.set(Array.isArray(value) ? value : []);
  }

  registerOnChange(fn: (value: CheckboxValue[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.isDisabled.set(isDisabled);
  }
}

/** 以 `===` 比對勾選狀態，限基本型別（物件從後端載入後參考不同，會對不上） */
export type CheckboxValue = string | number;

export interface CheckboxOption {
  label: string;
  value: CheckboxValue;
}
