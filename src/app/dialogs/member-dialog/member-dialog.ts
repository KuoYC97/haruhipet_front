import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ColDef } from 'ag-grid-community';
import { QueryGridComponent } from '../../shared/query/query-grid/query-grid';
import { MemberEntity } from '../../models/member.model';
import { graphQlList } from '../../core/services/graphql/graphql-page';
import { ListDialogBase } from '../list-dialog-base';

interface MemberDialogData {
  title?: string;
}

/**
 * 會員開窗選取元件 (Member Dialog Component)
 *
 * 供 `app-input-popup` 開啟，以 GraphQL `members` 查詢（後端分頁），只列 `status='ACTIVE'` 的會員，預設依會員編號排序。
 *
 * Grid 顯示欄位：`memberId`（會員編號）、`name`（姓名）、`mobilePhone`（手機）。
 *
 * 操作行為：輸入關鍵字後按「搜尋」或 Enter 才查詢，模糊比對會員編號、姓名、手機、市話（打字不即時過濾）；
 * 清除關鍵字重新列出全部；點欄位標題由後端排序；單擊列選取、雙擊列直接送出；
 * 「確認」需先選取列，「取消」與右上角關閉皆回傳 `null`。
 *
 * @example
 * ```html
 * <app-input-popup
 *   placeholder="請選擇"
 *   [dlgComponent]="memberDialog"
 *   dlgTitle="會員查詢"
 *   displayField="name"
 *   formControlName="member"
 * ></app-input-popup>
 * ```
 *
 * ```typescript
 * memberDialog = MemberDialogComponent;
 * // 回傳選取的會員（欄位見本元件 listConfig 的 fields），取消回傳 null
 * const selected: MemberEntity = { pk: '...', memberId: 'M00001', name: '王小明', mobilePhone: '0912345678', status: 'ACTIVE' };
 * ```
 */
@Component({
  selector: 'app-member-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, MatDialogModule, MatButtonModule, MatIconModule, QueryGridComponent],
  templateUrl: '../list-dialog.html',
  styleUrl: '../list-dialog.scss',
})
export class MemberDialogComponent extends ListDialogBase<MemberEntity> {
  private data = inject<MemberDialogData | null>(MAT_DIALOG_DATA, { optional: true });

  title = this.data?.title || '會員查詢';
  placeholder = '請輸入會員編號、姓名或電話搜尋…';
  /** 會員開窗的列表（GraphQL `members`）。參數規則見後端 repo `docs/contracts/api-conventions.md` §5「列表查詢」。 */
  protected listConfig = graphQlList({
    field: 'members',
    fields: 'pk memberId name mobilePhone phone status',
    sortable: ['status', 'memberId', 'name', 'mobilePhone'],
    params: { keyword: 'String', includeInactive: 'Boolean! = false' },
  });

  colDefs: ColDef<MemberEntity>[] = [
    { field: 'memberId', headerName: '會員編號', minWidth: 80 },
    { field: 'name', headerName: '姓名', minWidth: 120 },
    { field: 'mobilePhone', headerName: '手機', minWidth: 110 },
  ];

  protected searchArgs(): Record<string, unknown> {
    return { includeInactive: false };
  }
}
