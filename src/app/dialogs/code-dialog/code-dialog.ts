import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ColDef } from 'ag-grid-community';
import { QueryGridComponent } from '../../shared/query/query-grid/query-grid';
import { CodeItemEntity } from '../../models/code.model';
import { graphQlList } from '../../core/services/graphql/graphql-page';
import { ListDialogBase } from '../list-dialog-base';

/** 由 `app-input-popup` 透過 MatDialog 的 `data` 傳入 */
interface CodeDialogData {
  title?: string;
  codeId?: string;
}

/**
 * 代碼明細開窗選取元件 (Code Dialog Component)
 *
 * 供 `app-input-popup` 開啟（以 `[dlgData]="{ codeId }"` 傳入），以 GraphQL `codeItems` 查詢該類別的代碼明細（後端分頁）。
 * 只列類別本身為 `ACTIVE`、且明細亦為 `ACTIVE` 的資料，過濾由後端負責；預設依序號、再依名稱排序；未傳 `codeId` 時不查詢。
 *
 * Grid 顯示欄位：`codeItemId`（編號）、`name`（名稱）。
 *
 * 操作行為：輸入關鍵字後按「搜尋」或 Enter 才查詢，模糊比對編號與名稱（打字不即時過濾）；清除關鍵字重新列出全部；
 * 點欄位標題由後端排序；單擊列選取、雙擊列直接送出選取結果；
 * 「確認」按鈕需先選取列才可按下，「取消」與右上角關閉按鈕皆回傳 `null`。
 *
 * @example
 * ```html
 * <!-- 透過 app-input-popup 開啟，必須帶入 codeId（code 表的類別代碼）；未帶不查詢 -->
 * <app-input-popup
 *   placeholder="請選擇"
 *   [dlgComponent]="codeDialog"
 *   [dlgData]="{ codeId: 'D001' }"
 *   dlgTitle="代碼查詢"
 *   displayField="name"
 *   formControlName="codeitem"
 * ></app-input-popup>
 * ```
 *
 * ```typescript
 * // 回傳資料格式（選取的那一列，取消則回傳 null）
 * const selected: CodeItemEntity = { pk: '...', codeItemId: 'S', name: '短毛', seq: 1, status: 'ACTIVE' };
 * ```
 */
@Component({
  selector: 'app-code-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, MatDialogModule, MatButtonModule, MatIconModule, QueryGridComponent],
  templateUrl: '../list-dialog.html',
  styleUrl: '../list-dialog.scss',
})
export class CodeDialogComponent extends ListDialogBase<CodeItemEntity> {
  private data = inject<CodeDialogData | null>(MAT_DIALOG_DATA, { optional: true });

  title = this.data?.title || '代碼查詢';
  placeholder = '請輸入編號或名稱搜尋…';
  /** 選代碼開窗（GraphQL `codeItems`）：`codeId` 類別底下啟用的明細，類別停用或不存在時為空。 */
  protected listConfig = graphQlList({
    field: 'codeItems',
    fields: 'pk codeItemId name seq status',
    sortable: ['codeItemId', 'name', 'seq'],
    params: { codeId: 'String!', keyword: 'String' },
    filters: false,
  });

  colDefs: ColDef<CodeItemEntity>[] = [
    { field: 'codeItemId', headerName: '編號', minWidth: 80 },
    { field: 'name', headerName: '名稱', minWidth: 120 },
  ];

  protected searchArgs(): Record<string, unknown> {
    return { codeId: this.data?.codeId };
  }

  /** 未傳 codeId 時不查詢（不帶預設類別） */
  override loadData(): void {
    if (!this.data?.codeId) return;
    super.loadData();
  }
}
