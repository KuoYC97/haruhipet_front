import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ColDef } from 'ag-grid-community';
import { QueryGridComponent } from '../../shared/query/query-grid/query-grid';
import { BasicsvcEntity } from '../../models/basicsvc.model';
import { BASICSVC_LIST } from '../../models/basicsvc.graphql';
import { ListDialogBase } from '../list-dialog-base';

/** 由 `app-input-popup` 的 `dlgData` 傳入 */
interface BasicsvcDialogData {
  title?: string;
  speciesUid?: string;
}

/**
 * 基本服務開窗選取元件 (Basicsvc Dialog Component)
 *
 * 供 `app-input-popup` 開啟，以 GraphQL `basicsvcs` 查詢（後端分頁），只列 `status='ACTIVE'` 且 `speciesUid` 等於
 * `data.speciesUid` 的基本服務，預設依 `basicsvcId` 排序；未傳 `speciesUid` 時不查詢、不列任何資料。
 *
 * Grid 顯示欄位：`basicsvcId`（編號）、`name`（名稱）。
 *
 * 操作行為：輸入關鍵字後按「搜尋」或 Enter 才查詢，模糊比對編號、名稱（打字不即時過濾）；清除關鍵字重新列出全部；
 * 點欄位標題由後端排序；單擊列選取、雙擊列直接送出；
 * 「確認」需先選取列，「取消」與右上角關閉皆回傳 `null`。
 *
 * @example
 * ```html
 * <app-input-popup
 *   placeholder="請選擇基本服務"
 *   [dlgComponent]="basicsvcDialog"
 *   [dlgData]="{ speciesUid: speciesUid() }"
 *   dlgTitle="基本服務查詢"
 *   displayField="name"
 *   formControlName="basicsvc"
 * ></app-input-popup>
 * ```
 *
 * ```typescript
 * basicsvcDialog = BasicsvcDialogComponent;
 * // 回傳選取的基本服務（欄位見 models/basicsvc.graphql.ts 的 BASICSVCS_QUERY），取消回傳 null
 * ```
 */
@Component({
  selector: 'app-basicsvc-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, MatDialogModule, MatButtonModule, MatIconModule, QueryGridComponent],
  templateUrl: '../list-dialog.html',
  styleUrl: '../list-dialog.scss',
})
export class BasicsvcDialogComponent extends ListDialogBase<BasicsvcEntity> {
  private data = inject<BasicsvcDialogData | null>(MAT_DIALOG_DATA, { optional: true });

  title = this.data?.title || '基本服務查詢';
  placeholder = '請輸入編號或名稱搜尋…';
  protected listConfig = BASICSVC_LIST;

  colDefs: ColDef<BasicsvcEntity>[] = [
    { field: 'basicsvcId', headerName: '編號', minWidth: 100 },
    { field: 'name', headerName: '名稱', minWidth: 160 },
  ];

  protected searchArgs(): Record<string, unknown> {
    return {
      includeInactive: false,
      filters: [{ field: 'speciesUid', op: 'EQ', value: this.data?.speciesUid }],
    };
  }

  /** 未傳物種時不查詢 */
  override loadData(): void {
    if (!this.data?.speciesUid) return;
    super.loadData();
  }
}
