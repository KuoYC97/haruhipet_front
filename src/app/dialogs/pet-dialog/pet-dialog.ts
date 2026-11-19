import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ColDef } from 'ag-grid-community';
import { QueryGridComponent } from '../../shared/query/query-grid/query-grid';
import { PetEntity } from '../../models/pet.model';
import { PET_LIST } from '../../models/pet.graphql';
import { ListDialogBase } from '../list-dialog-base';

/**
 * 毛孩開窗選取元件 (Pet Dialog Component)
 *
 * 供 `app-input-popup` 開啟，以 GraphQL `pets` 查詢（後端分頁），只列 `status='ACTIVE'` 的毛孩，
 * 預設依毛孩編號排序。
 *
 * Grid 顯示欄位：`petId`（毛孩編號）、`name`（毛孩）、`member.name`（飼主）、`species.name`（物種）。
 *
 * 操作行為：輸入關鍵字後按「搜尋」或 Enter 才查詢，模糊比對毛孩名稱、編號、飼主姓名（打字不即時過濾）；
 * 清除關鍵字重新列出全部；點欄位標題由後端排序；單擊列選取、雙擊列直接送出；
 * 「確認」需先選取列，「取消」與右上角關閉皆回傳 `null`。
 *
 * @example
 * ```html
 * <app-input-popup
 *   placeholder="請選擇毛孩"
 *   [dlgComponent]="petDialog"
 *   dlgTitle="毛孩查詢"
 *   displayField="name"
 *   formControlName="pet"
 * ></app-input-popup>
 * ```
 *
 * ```typescript
 * petDialog = PetDialogComponent;
 * // 回傳選取的毛孩（欄位見 models/pet.graphql.ts 的 PETS_QUERY：含 speciesUid、member、species、variety），取消回傳 null
 * ```
 */
@Component({
  selector: 'app-pet-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, MatDialogModule, MatButtonModule, MatIconModule, QueryGridComponent],
  templateUrl: '../list-dialog.html',
  styleUrl: '../list-dialog.scss',
})
export class PetDialogComponent extends ListDialogBase<PetEntity> {
  private data = inject<{ title?: string } | null>(MAT_DIALOG_DATA, { optional: true });

  title = this.data?.title || '毛孩查詢';
  placeholder = '請輸入毛孩名稱、編號或飼主姓名搜尋…';
  protected listConfig = PET_LIST;

  colDefs: ColDef<PetEntity>[] = [
    { field: 'petId', headerName: '毛孩編號', minWidth: 100 },
    { field: 'name', headerName: '毛孩', minWidth: 100 },
    { field: 'member.name', headerName: '飼主', minWidth: 100 },
    { field: 'species.name', headerName: '物種', minWidth: 80 },
  ];

  protected searchArgs(): Record<string, unknown> {
    return { includeInactive: false };
  }
}
