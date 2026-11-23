import { Directive, OnInit, inject, signal } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';
import { Apollo } from 'apollo-angular';
import { ColDef } from 'ag-grid-community';
import { GridPageFetcher } from '../shared/query/query-grid/query-grid';
import { GraphQlListConfig, graphQlPageFetcher, serverSortableColDefs } from '../core/services/graphql/graphql-page';

/**
 * 列表型開窗共同父類別（後端分頁）：按搜尋或 Enter 才以關鍵字向 GraphQL 查詢，換頁、排序也由後端處理；
 * 打字不會即時過濾。子類別提供 `listConfig` 與 `searchArgs()`（關鍵字以外的固定條件，例如只列啟用）；
 * 選取、確認、取消由本類別處理。版面與樣式為同目錄的 `list-dialog.html`、`list-dialog.scss`。
 *
 * @example
 * ```typescript
 * export class PetDialogComponent extends ListDialogBase<PetEntity> {
 *   title = '毛孩查詢';
 *   placeholder = '請輸入毛孩名稱、編號或飼主姓名搜尋…';
 *   colDefs: ColDef<PetEntity>[] = [{ field: 'name', headerName: '毛孩' }];
 *   protected listConfig = graphQlList({ field: 'pets', fields: 'pk name', sortable: ['name'] });
 *   protected searchArgs() {
 *     return { includeInactive: false };
 *   }
 * }
 * ```
 */
@Directive()
export abstract class ListDialogBase<T> implements OnInit {
  private dialogRef = inject(MatDialogRef);
  private apollo = inject(Apollo);

  abstract title: string;
  abstract placeholder: string;
  abstract colDefs: ColDef<T>[];

  protected abstract listConfig: GraphQlListConfig;

  keyword = signal('');
  selectedRow = signal<T | null>(null);
  pageFetcher = signal<GridPageFetcher<T> | undefined>(undefined);

  private sortableColDefs?: ColDef<T>[];

  /** 交給表格的欄位定義：不在 `listConfig.sortable` 的欄位不可排序；只算一次，表格不會因參照改變而重建欄位 */
  get gridColDefs(): ColDef<T>[] {
    this.sortableColDefs ??= serverSortableColDefs(this.colDefs, this.listConfig.sortable);
    return this.sortableColDefs;
  }

  /** 關鍵字以外的查詢參數 */
  protected abstract searchArgs(): Record<string, unknown>;

  ngOnInit(): void {
    this.loadData();
  }

  /** 以目前的關鍵字重新查詢（搜尋按鈕、Enter、清除關鍵字） */
  loadData(): void {
    this.selectedRow.set(null);
    const keyword = this.keyword().trim() || null;
    this.pageFetcher.set(graphQlPageFetcher<T>(this.apollo, this.listConfig, { ...this.searchArgs(), keyword }));
  }

  onKeywordChange(value: string): void {
    this.keyword.set(value);
    this.selectedRow.set(null);
  }

  clearSearch(): void {
    this.keyword.set('');
    this.loadData();
  }

  onEnter(): void {
    this.loadData();
  }

  onRowClicked(data: T): void {
    this.selectedRow.set(data);
  }

  onRowDoubleClicked(data: T): void {
    this.dialogRef.close(data);
  }

  onConfirm(): void {
    if (this.selectedRow()) this.dialogRef.close(this.selectedRow());
  }

  onClose(): void {
    this.dialogRef.close(null);
  }
}
