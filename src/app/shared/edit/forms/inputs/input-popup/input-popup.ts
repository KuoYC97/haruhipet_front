import { Component, DestroyRef, forwardRef, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ControlValueAccessor, FormControl, ReactiveFormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { ComponentType } from '@angular/cdk/portal';
import { MatDialog } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

/** Dialog 回傳的資料列；顯示欄位由 `displayField` 指定，故值型別為 `unknown` */
type PopupRow = Record<string, unknown>;

/**
 * app-input-popup
 *
 * 開窗輸入框元件。
 *
 * 功能：
 * - 點擊輸入框或按鈕開啟 Dialog
 * - 從 Dialog 選擇資料後回填
 * - 支援 ControlValueAccessor
 * - 表單值為選取的整筆資料，`displayField` 指定畫面顯示的欄位（存整筆，載入既有資料時才能顯示名稱）
 *
 * @example
 * ```html
 * <!-- 一般選單 (如選擇會員)，不需傳入 dlgData -->
 * <app-input-popup
 *   placeholder="請選擇會員"
 *   [dlgComponent]="memberDialog"
 *   dlgTitle="會員查詢"
 *   displayField="name"
 *   formControlName="member"
 * ></app-input-popup>
 *
 * <!-- 開窗需要參數時以 dlgData 傳入：CodeDialogComponent 必定要帶 codeId（code 表的類別代碼） -->
 * <app-input-popup
 *   placeholder="請選擇"
 *   [dlgComponent]="codeDialog"
 *   [dlgData]="{ codeId: 'D001' }"
 *   dlgTitle="代碼查詢"
 *   displayField="name"
 *   formControlName="codeitem"
 * ></app-input-popup>
 * ```
 */
@Component({
  selector: 'app-input-popup',
  standalone: true,
  imports: [ReactiveFormsModule, MatButtonModule, MatIconModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => InputPopupComponent),
      multi: true,
    },
  ],
  template: `
    <div class="popup-container" [class.disabled]="isDisabled()">
      <input type="text" class="popup-text" [value]="displayValue()" (click)="openDialog()" readonly />

      @if (formControl.value && !isDisabled()) {
        <button type="button" mat-icon-button class="action-btn clear-btn" title="清除" (click)="clearValue()">
          <mat-icon>close</mat-icon>
        </button>
      }

      <button
        type="button"
        mat-icon-button
        class="action-btn open-btn"
        [disabled]="isDisabled()"
        title="開啟查詢視窗"
        (click)="openDialog()"
      >
        <mat-icon>open_in_new</mat-icon>
      </button>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        height: 100%;
      }

      .popup-container {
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

        .popup-text {
          flex: 1;
          min-width: 0;
          height: 100%;
          padding: 0 8px;
          outline: none;
          border: none;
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
          border-radius: 0 !important;
          cursor: pointer;
          transition: background-color 0.2s;

          ::ng-deep .mat-mdc-button-persistent-ripple,
          ::ng-deep .mat-mdc-button-ripple {
            border-radius: 0 !important;
          }

          mat-icon {
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 20px !important;
            color: var(--k-color-icon) !important;
          }
        }

        .clear-btn {
          width: 32px;

          mat-icon {
            color: var(--k-color-icon-muted) !important;
          }
        }

        .open-btn {
          width: 40px;
          background: var(--k-input-btn-bg);
          border-left: 1px solid var(--k-input-btn-border-color);
        }
      }
    `,
  ],
})
export class InputPopupComponent implements ControlValueAccessor {
  private dialog = inject(MatDialog);
  private destroyRef = inject(DestroyRef);

  dlgComponent = input.required<ComponentType<unknown>>();

  dlgWidth = input<string>('560px');
  dlgHeight = input<string>('600px');
  dlgTitle = input<string>();
  /** 傳給開窗元件的資料（併入 MatDialog 的 data），例：CodeDialog 的 `{ codeId }`、BasicsvcDialog 的 `{ speciesUid }` */
  dlgData = input<Record<string, unknown>>({});

  displayField = input<string>('name');

  formControl = new FormControl();

  isDisabled = signal(false);
  displayValue = signal('');

  onChange: (value: unknown) => void = () => {
    /* 尚未綁定表單時不做事，由 registerOnChange 覆寫 */
  };
  onTouched: () => void = () => {
    /* 尚未綁定表單時不做事，由 registerOnTouched 覆寫 */
  };

  writeValue(value: unknown): void {
    this.formControl.setValue(value ?? null, { emitEvent: false });
    this.updateDisplayValue(value);
  }

  registerOnChange(fn: (value: unknown) => void): void {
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

  openDialog(): void {
    if (this.isDisabled()) return;

    const ref = this.dialog.open(this.dlgComponent(), {
      width: this.dlgWidth(),
      height: this.dlgHeight(),
      data: {
        ...this.dlgData(),
        title: this.dlgTitle(),
      },
      maxWidth: '100vw',
      disableClose: false,
      panelClass: 'k-dialog-panel',
    });

    ref
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res: unknown) => {
          this.onTouched();

          if (res === null || res === undefined) return;

          this.setValue(res);
        },
        error: (err) => console.error('Input popup dialog error:', err),
      });
  }

  clearValue(): void {
    this.setValue(null);
    this.onTouched();
  }

  private isRow(value: unknown): value is PopupRow {
    return typeof value === 'object' && value !== null;
  }

  private setValue(value: unknown): void {
    this.formControl.setValue(value);
    this.onChange(value);
    this.updateDisplayValue(value);
  }

  private updateDisplayValue(res: unknown): void {
    if (!res) {
      this.displayValue.set('');
      return;
    }

    if (this.isRow(res)) {
      const text = res[this.displayField()];
      this.displayValue.set(String(text ?? ''));
      return;
    }

    this.displayValue.set(String(res));
  }
}
