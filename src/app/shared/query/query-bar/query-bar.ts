import { ChangeDetectionStrategy, Component, input, model, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCheckboxModule, MatCheckboxChange } from '@angular/material/checkbox';
import { TranslateModule } from '@ngx-translate/core';

/**
 * 查詢與操作按鈕工具列元件 (Query Bar Component)
 *
 * 用於頁面頂部，提供標準的「新增」與「查詢」按鈕排版。支援選取性顯示，並提供投影插槽 (ng-content)
 * 供開發者置入自訂的操作按鈕或篩選條件。
 *
 * 版面分兩組：「新增」「查詢」與投影按鈕靠左；關鍵字框＋放大鏡鈕與「顯示停用」勾選框靠右。
 *
 * 內建「顯示停用」勾選框（`showInactiveToggle` + `includeInactive`）：未勾選時頁面只顯示啟用資料，勾選後顯示全部
 * （含停用）。未傳入 `showInactiveToggle`（預設）時不顯示。
 *
 * 內建日期篩選（`showDate` + `date`，`yyyy-MM-dd`）：變更且有值時觸發 `searchClick`。
 *
 * 內建關鍵字框（`showKeyword` + `keyword`）：Enter 或點放大鏡鈕觸發 `searchClick`。關鍵字組自帶查詢入口，
 * 不需另開 `showSearch`。
 *
 * @example
 * ```html
 * <!-- 基礎用法：啟用新增與查詢按鈕 -->
 * <app-query-bar [showSearch]="true" (add)="onAdd()" (searchClick)="onSearch()">
 *   <!-- 額外自訂按鈕 -->
 *   <button mat-flat-button color="primary" (click)="onExport()">匯出</button>
 * </app-query-bar>
 * ```
 *
 * @example
 * ```html
 * <!-- 帶「顯示停用」勾選框：勾選即重新查詢（篩選在後端） -->
 * <app-query-bar (add)="onAdd()" (searchClick)="fetchGridData()"
 *   [showInactiveToggle]="true" [includeInactive]="includeInactive()"
 *   (includeInactiveChange)="onIncludeInactiveChange($event)">
 * </app-query-bar>
 * ```
 *
 * ```typescript
 * includeInactive = signal(false);
 *
 * onIncludeInactiveChange(value: boolean) {
 *   this.includeInactive.set(value);
 *   this.fetchGridData();
 * }
 *
 * protected searchArgs() {
 *   return { includeInactive: this.includeInactive() };
 * }
 * ```
 *
 * @example
 * ```html
 * <!-- 帶關鍵字欄：頁面在 QuerySuper.searchArgs() 帶入 keyword -->
 * <app-query-bar [showKeyword]="true" [(keyword)]="keyword"
 *   (add)="onAdd()" (searchClick)="fetchGridData()">
 * </app-query-bar>
 * ```
 *
 * ```typescript
 * keyword = signal('');
 *
 * protected searchArgs() {
 *   return { keyword: this.keyword().trim() || null };
 * }
 * ```
 *
 * @example
 * ```html
 * <!-- 帶日期篩選（yyyy-MM-dd）：變更日期即觸發 searchClick，頁面在 searchArgs() 帶入日期條件 -->
 * <app-query-bar [showDate]="true" [(date)]="apptDate"
 *   (add)="onAdd()" (searchClick)="fetchGridData()">
 * </app-query-bar>
 * ```
 *
 * ```typescript
 * apptDate = signal(todayString());
 *
 * protected searchArgs() {
 *   return { filters: [{ field: 'apptDate', op: 'EQ', value: this.apptDate() }] };
 * }
 * ```
 */
@Component({
  selector: 'app-query-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatIconModule, MatCheckboxModule, TranslateModule],
  template: `
    <div class="toolbar">
      <div class="action-group">
        @if (showAdd()) {
          <button type="button" mat-stroked-button class="k-barbutton" (click)="add.emit()">
            <mat-icon>add</mat-icon>
            {{ 'common.add' | translate }}
          </button>
        }
        @if (showSearch()) {
          <button type="button" mat-stroked-button class="k-barbutton" (click)="searchClick.emit()">
            <mat-icon>search</mat-icon>
            {{ 'common.search' | translate }}
          </button>
        }
        <ng-content></ng-content>
      </div>

      @if (showDate() || showKeyword() || showInactiveToggle()) {
        <div class="filter-group">
          @if (showDate()) {
            <div class="keyword-box date-box">
              <input
                type="date"
                class="keyword-input"
                [attr.aria-label]="'common.date' | translate"
                [value]="date()"
                (change)="onDateChange($event)"
              />
            </div>
          }
          @if (showKeyword()) {
            <div class="keyword-box">
              <button
                type="button"
                class="keyword-search"
                [attr.aria-label]="'common.search' | translate"
                (click)="searchClick.emit()"
              >
                <mat-icon>search</mat-icon>
              </button>
              <input
                type="text"
                class="keyword-input"
                [value]="keyword()"
                (input)="onKeywordInput($event)"
                (keydown.enter)="searchClick.emit()"
              />
            </div>
          }
          @if (showInactiveToggle()) {
            <mat-checkbox [checked]="includeInactive()" (change)="onInactiveToggleChange($event)">
              {{ 'common.show_inactive' | translate }}
            </mat-checkbox>
          }
        </div>
      }
    </div>
  `,
  styles: [
    `
      @use '@angular/material' as mat;

      .toolbar {
        display: flex;
        box-sizing: border-box;
        padding: 6px 0;
        gap: 8px;
        align-items: center;
        flex-wrap: nowrap;
        overflow-x: auto;
        scrollbar-width: none;
        &::-webkit-scrollbar {
          display: none;
        }
      }

      .keyword-box {
        display: flex;
        align-items: center;
        width: 300px;
        min-width: 120px;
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

      .keyword-search {
        display: inline-flex;
        align-items: center;
        height: 100%;
        padding: 0 4px 0 10px;
        border: none;
        background: none;
        color: var(--k-input-text-color);
        cursor: pointer;

        mat-icon {
          font-size: 20px;
          width: 20px;
          height: 20px;
        }
      }

      .keyword-input {
        flex: 1;
        min-width: 0;
        height: 100%;
        padding: 0 10px 0 4px;
        border: none;
        outline: none;
        background: transparent;
        color: var(--k-input-text-color);
      }

      .date-box {
        width: 170px;

        .keyword-input {
          padding: 0 10px;
        }
      }

      .action-group {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;
      }

      .filter-group {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
        margin-left: auto;

        mat-checkbox {
          flex-shrink: 0;
          @include mat.checkbox-overrides(
            (
              state-layer-size: 28px,
            )
          );
        }
      }
    `,
  ],
})
export class QueryBarComponent {
  showSearch = input(false);
  showAdd = input(true);
  showKeyword = input(false);
  showInactiveToggle = input(false);
  showDate = input(false);
  keyword = model<string>('');
  /** 日期篩選值 `yyyy-MM-dd` */
  date = model<string>('');

  includeInactive = model(false);

  add = output<void>();
  searchClick = output<void>();

  onInactiveToggleChange(event: MatCheckboxChange): void {
    this.includeInactive.set(event.checked);
  }

  /** 日期篩選必有值：清空時還原原值、不查詢 */
  onDateChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.value) {
      input.value = this.date();
      return;
    }
    this.date.set(input.value);
    this.searchClick.emit();
  }

  onKeywordInput(event: Event): void {
    this.keyword.set((event.target as HTMLInputElement).value);
  }
}
