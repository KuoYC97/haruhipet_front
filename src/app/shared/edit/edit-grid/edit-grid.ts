import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { AbstractControl, FormArray, FormGroup } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog } from '@angular/material/dialog';
import { AgGridAngular } from 'ag-grid-angular';
import {
  ColDef,
  ColGroupDef,
  GridApi,
  IRowNode,
  RowClassRules,
  GridReadyEvent,
  RowDoubleClickedEvent,
  SelectionChangedEvent,
  Theme,
  themeQuartz,
} from 'ag-grid-community';
import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { Observable, distinctUntilChanged, map, skip, startWith } from 'rxjs';

/**
 * 可編輯明細表格元件 (Edit Grid Component)
 *
 * 負責包裝 AG Grid 展示與表單控制 (FormArray)。當頁面處於新增或編輯狀態時，
 * 提供「新增」、「插入」與「刪除」明細行按鈕；雙擊行時可開啟自訂 Dialog 進行該列資料的編輯。
 *
 * @template TData RowData 型別，由外部傳入的 colDefs 自動推導。
 *
 * @example
 * ```html
 * <!-- 編輯明細明細表格用法 -->
 * <app-edit-grid
 *   [mode]="editMode()"
 *   [formArray]="detailsFormArray"
 *   [colDefs]="gridColDefs"
 *   [createGroup]="createDetailGroup"
 *   [openDialog]="openDetailDialog">
 * </app-edit-grid>
 * ```
 *
 * ```typescript
 * // createGroup 函式範例
 * createDetailGroup = (data?: DetailData) => new FormGroup({
 *   id: new FormControl(data?.id),
 *   name: new FormControl(data?.name)
 * });
 *
 * // openDetailDialog 函式範例
 * openDetailDialog = (data?: DetailData): Observable<DetailData | null> => {
 *   const ref = this.dialog.open(DetailEditDialogComponent, { data });
 *   return ref.afterClosed();
 * };
 * ```
 *
 * 刪除前檢查（選填）：回傳訊息就擋下並顯示，回傳 null 則照常刪除。
 *
 * ```html
 * <app-edit-grid ... [beforeDelete]="checkDelete"></app-edit-grid>
 * ```
 *
 * ```typescript
 * checkDelete = (row: DetailData): string | null =>
 *   this.isInUse(row.id) ? '此列使用中，無法刪除' : null;
 * ```
 *
 * 後端欄位驗證錯誤：FormArray 列控制項帶 `server` 錯誤（`EditSuper.onSave()` 依 Problem Details
 * 的 `errors` 設定，如 `emrs[1].mobilePhone`）時，整列淡紅底、該格標紅框、滑鼠移上顯示錯誤訊息；
 * 雙擊該列開窗修正存回後消失。依 `colDef.field` 對應控制項（沒有對應欄位的錯誤只標整列），頁面不需額外設定；
 * 頁面欄位自帶的 `cellClassRules`／`tooltipValueGetter` 會保留，有錯誤時提示以錯誤訊息優先。
 */
@Component({
  selector: 'app-edit-grid',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, AgGridAngular, TranslateModule],
  template: `
    <div class="grid-container">
      @if (mode() !== 'b') {
        <div class="grid-toolbar">
          <button type="button" (click)="onAdd()">
            <mat-icon>add</mat-icon>
            {{ 'common.add' | translate }}
          </button>
          <button type="button" color="accent" (click)="onInsert()">
            <mat-icon>input</mat-icon>
            {{ 'common.insert' | translate }}
          </button>
          <button type="button" color="warn" (click)="onDelete()">
            <mat-icon>delete</mat-icon>
            {{ 'common.delete' | translate }}
          </button>
        </div>
      }

      <ag-grid-angular
        style="height: 100%"
        [theme]="theme"
        [rowData]="gridData()"
        [columnDefs]="columnDefs()"
        [defaultColDef]="defaultColDef"
        [rowClassRules]="rowClassRules"
        [rowSelection]="'single'"
        [suppressMovableColumns]="true"
        (rowDoubleClicked)="onRowDoubleClicked($event)"
        (selectionChanged)="onSelectionChanged($event)"
        (gridReady)="onGridReady($event)"
      />
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        height: 100%;
      }

      .grid-container {
        display: flex;
        flex-direction: column;
        height: 100%;
        border-radius: 0 0 12px 12px;
        overflow: hidden;
      }

      .grid-toolbar {
        display: flex;
        flex-direction: row;
        justify-content: flex-start;
        align-items: center;
        height: 32px;
        background-color: #e2e8f0;
        border-bottom: 1px solid #94a3b8;

        button {
          display: inline-flex;
          flex-direction: row;
          justify-content: center;
          align-items: center;
          width: 80px;
          font-size: 14px;
          cursor: pointer;

          &:hover {
            color: #94a3b8;
          }

          .mat-icon {
            display: flex;
            justify-content: center;
            align-items: center;
            font-size: 16px;
          }
        }
      }
    `,
  ],
})
export class EditGridComponent<TData extends Record<string, unknown>> {
  private dialog = inject(MatDialog);
  private translate = inject(TranslateService);

  colDefs = input.required<ColDef<TData>[]>();
  customClass = input<string>('');

  mode = input.required<string>();
  formArray = input.required<FormArray>();
  createGroup = input.required<(data?: TData) => FormGroup>();
  openDialog = input.required<(data?: TData) => Observable<TData | null>>();

  beforeDelete = input<((row: TData) => string | null) | undefined>(undefined);

  gridData = signal<TData[]>([]);
  selectedIndex = signal<number>(-1);

  /** AG Grid 初始化後由 onGridReady 設定，供需要直接操作 Grid API 時使用。 */
  gridApi: GridApi<TData> | null = null;

  theme: Theme | 'legacy' = myTheme;
  defaultColDef: ColDef<TData> = {
    flex: 1,
    sortable: true,
  };

  /** 頁面 `colDefs` 逐欄併入後端錯誤標記；併在欄位本身而非 `defaultColDef`，頁面自帶同名屬性時才不會互相覆蓋 */
  columnDefs = computed(() =>
    this.colDefs().map((col): ColDef<TData> => ({
      ...col,
      cellClassRules: {
        ...col.cellClassRules,
        'k-cell-error': (params) => this.serverError(params.node, params.colDef) !== null,
      },
      tooltipValueGetter: (params) => this.serverError(params.node, params.colDef) ?? col.tooltipValueGetter?.(params),
    })),
  );

  /** 列內任一控制項帶 `server` 錯誤（含沒有對應欄位顯示的控制項）時標記整列 */
  rowClassRules: RowClassRules<TData> = {
    'k-row-error': (params) => serverErrorEntries(this.rowControl(params.node)).length > 0,
  };

  constructor() {
    effect((onCleanup) => {
      const fa = this.formArray();
      if (fa) {
        this.gridData.set(fa.value as TData[]);

        // 讀 fa.value 而非 emit 的值：訂閱者在 valueChanges 途中再改 FormArray（如自動加列）時，
        // 較早發出的這次 emit 帶的是舊值，會蓋掉已更新的列
        const sub = fa.valueChanges.subscribe(() => {
          this.gridData.set(fa.value as TData[]);
        });
        // setErrors 只改狀態不改值，rowData 不變，需重繪才會套用 k-cell-error／k-row-error；只在錯誤內容變動時重繪
        const errorSnapshot = () =>
          JSON.stringify(
            fa.controls.flatMap((row, index) => serverErrorEntries(row).map((entry) => [index, ...entry])),
          );
        const statusSub = fa.statusChanges
          .pipe(map(errorSnapshot), startWith(errorSnapshot()), distinctUntilChanged(), skip(1))
          .subscribe(() => this.gridApi?.redrawRows());

        onCleanup(() => {
          sub.unsubscribe();
          statusSub.unsubscribe();
        });
      }
    });
  }

  /** Grid 列對應的 FormArray 列；列號為負（pinned 列等）時不取，`FormArray.at(-1)` 會回傳最後一列 */
  private rowControl(node?: IRowNode<TData>): AbstractControl | undefined {
    const row = node?.sourceRowIndex ?? -1;
    return row < 0 ? undefined : this.formArray().at(row);
  }

  /** 該格對應的 FormArray 控制項的後端驗證錯誤訊息（`EditSuper.onSave()` 設定的 `server` 錯誤） */
  private serverError(node?: IRowNode<TData>, colDef?: ColDef<TData> | ColGroupDef<TData> | null): string | null {
    const field = colDef && 'field' in colDef ? colDef.field : undefined;
    if (!field) return null;
    const message: unknown = this.rowControl(node)?.get(field)?.errors?.['server'];
    return typeof message === 'string' ? message : null;
  }

  onGridReady(params: GridReadyEvent<TData>): void {
    this.gridApi = params.api;
  }

  onSelectionChanged(event: SelectionChangedEvent<TData>): void {
    const selectedNodes = event.api.getSelectedNodes();
    if (selectedNodes.length > 0) {
      this.selectedIndex.set(selectedNodes[0].sourceRowIndex);
    } else {
      this.selectedIndex.set(-1);
    }
  }

  onRowDoubleClicked(event: RowDoubleClickedEvent<TData>): void {
    if (event.rowIndex === null) return;
    const index = event.node.sourceRowIndex;

    this.openDialog()(event.data).subscribe({
      next: (res) => {
        if (res) {
          this.formArray().at(index).patchValue(res);
        }
      },
      error: (err) => console.error('Edit grid dialog error:', err),
    });
  }

  onAdd(): void {
    this.openDialog()().subscribe({
      next: (res) => {
        if (res) {
          this.formArray().push(this.createGroup()(res));
        }
      },
      error: (err) => console.error('Edit grid dialog error:', err),
    });
  }

  onInsert(): void {
    const index = this.selectedIndex();
    if (index === -1) {
      this.showConfirm(this.translate.instant('edit-grid.please_select_row'), false);
      return;
    }

    this.openDialog()().subscribe({
      next: (res) => {
        if (res) {
          this.formArray().insert(index, this.createGroup()(res));
        }
      },
      error: (err) => console.error('Edit grid dialog error:', err),
    });
  }

  onDelete(): void {
    const index = this.selectedIndex();
    if (index === -1) {
      this.showConfirm(this.translate.instant('edit-grid.please_select_row'), false);
      return;
    }
    const blockedMessage = this.beforeDelete()?.(this.formArray().at(index).value as TData);
    if (blockedMessage) {
      this.showConfirm(blockedMessage, false);
      return;
    }
    this.formArray().removeAt(index);
    this.selectedIndex.set(-1);
  }

  private showConfirm(message: string, showCancel = true) {
    return this.dialog.open(ConfirmDialogComponent, {
      data: { message, showCancel },
    });
  }
}

/** 一列（FormGroup）內帶 `server` 錯誤的 [控制項名稱, 訊息] */
function serverErrorEntries(row: AbstractControl | undefined): [string, unknown][] {
  if (!(row instanceof FormGroup)) return [];
  return Object.entries(row.controls)
    .map(([key, control]): [string, unknown] => [key, control.errors?.['server']])
    .filter(([, message]) => message !== undefined);
}

const myTheme = themeQuartz.withParams({
  headerHeight: 42,
  headerBackgroundColor: '#e2e8f0',
  oddRowBackgroundColor: '#f8fafc',
  selectedRowBackgroundColor: '#bae6fd',
  rowHoverColor: 'rgba(3, 105, 161, 0.05)',
  rangeSelectionBorderColor: 'transparent',
  borderColor: '#94a3b8',
  wrapperBorder: false,
  wrapperBorderRadius: 0,
});
