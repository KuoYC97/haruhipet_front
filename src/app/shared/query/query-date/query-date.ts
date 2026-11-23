import { ChangeDetectionStrategy, Component, model, output } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';

/**
 * 查詢頁的日期篩選框 (Query Date Component)
 *
 * 只有部分模組的查詢頁需要日期篩選，故獨立成元件，由頁面以內容投影放進 `app-query-bar` 的右側插槽（`end`）。
 * 日期格式 `yyyy-MM-dd`，以 `[(date)]` 雙向綁定；使用者選好日期時觸發 `dateSelected`，頁面在此重新查詢。
 * 使用者手動清空時還原原值、不觸發查詢；頁面程式把 `date` 設為空字串（例如「全部」按鈕）則顯示為空。
 *
 * @example
 * ```html
 * <app-query-bar (add)="onAdd()">
 *   <app-query-date end [(date)]="apptDate" (dateSelected)="fetchGridData()"></app-query-date>
 *   <button end type="button" mat-stroked-button class="k-barbutton k-barbutton-inverse k-barbutton-narrow" (click)="onAll()">全部</button>
 * </app-query-bar>
 * ```
 *
 * ```typescript
 * apptDate = signal('');
 *
 * protected searchArgs() {
 *   const apptDate = this.apptDate();
 *   return apptDate ? { filters: [{ field: 'apptDate', op: 'EQ', value: apptDate }] } : {};
 * }
 * ```
 */
@Component({
  selector: 'app-query-date',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslateModule],
  template: `
    <div class="date-box">
      <input
        type="date"
        class="date-input"
        [attr.aria-label]="'common.date' | translate"
        [value]="date()"
        (change)="onDateChange($event)"
      />
    </div>
  `,
  styles: [
    `
      .date-box {
        display: flex;
        align-items: center;
        width: 170px;
        height: var(--k-barbutton-height);
        box-sizing: border-box;
        border: 1px solid var(--k-input-border-color);
        border-radius: 12px;
        background-color: #ffffff;
        transition: all 0.2s;

        &:focus-within {
          border-color: var(--k-input-focus-color);
          box-shadow: 0 0 0 3px var(--k-input-focus-shadow);
        }
      }

      .date-input {
        flex: 1;
        min-width: 0;
        height: 100%;
        padding: 0 10px;
        border: none;
        outline: none;
        background: transparent;
        color: var(--k-input-text-color);
      }
    `,
  ],
})
export class QueryDateComponent {
  /** 日期值 `yyyy-MM-dd`，空字串表示未指定 */
  date = model<string>('');

  /** 使用者選好日期時觸發 */
  dateSelected = output<void>();

  onDateChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.value) {
      input.value = this.date();
      return;
    }
    this.date.set(input.value);
    this.dateSelected.emit();
  }
}
