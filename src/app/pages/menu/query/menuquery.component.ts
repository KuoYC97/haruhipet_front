import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ColDef, ValueFormatterParams } from 'ag-grid-community';
import { QueryBarComponent } from '../../../shared/query/query-bar/query-bar';
import { QueryGridComponent } from '../../../shared/query/query-grid/query-grid';
import { QuerySuper } from '../../../core/super/query/query-super';
import { MenuEntity, MenuStatus } from '../../../models/menu.model';
import { graphQlList } from '../../../core/services/graphql/graphql-page';
import { LayoutComponent } from '../../../shared/layout/layout';

/** 選單查詢頁的一列：多帶上層節點的顯示名稱 */
export type MenuRow = MenuEntity & { parent?: { nodeId: string; label: string } | null };

@Component({
  selector: 'app-menuquery',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [QueryBarComponent, QueryGridComponent, LayoutComponent],
  templateUrl: './menuquery.component.html',
  styleUrl: './menuquery.component.scss',
})
export class MenuQueryComponent extends QuerySuper<MenuRow> {
  protected override titleField: keyof MenuRow = 'label';
  /** 選單查詢頁（GraphQL `menus`，後端分頁）。參數規則見後端 repo `docs/contracts/api-conventions.md` §5「列表查詢」。 */
  protected listConfig = graphQlList({
    field: 'menus',
    fields: 'pk nodeId label parentId path seq status parent { pk nodeId label }',
    sortable: ['status', 'nodeId', 'parentId', 'label', 'path', 'seq'],
    params: { keyword: 'String', includeInactive: 'Boolean! = false' },
  });

  /**
   * 預設排序（上層節點、第一層在前，再依排序值）由後端處理：表格一次只能送一個排序欄位給後端，
   * 所以欄位不標預設排序，未點欄位標題時由後端套用。
   */
  colDefs: ColDef<MenuRow>[] = [
    {
      field: 'status',
      headerName: '狀態',
      valueFormatter: (p: ValueFormatterParams<MenuRow, MenuStatus>) => (p.value === 'ACTIVE' ? '啟用' : '停用'),
    },
    { field: 'nodeId', headerName: '節點代碼' },
    {
      field: 'parentId',
      headerName: '上層節點',
      valueFormatter: (p: ValueFormatterParams<MenuRow, string | null>) =>
        p.value ? (p.data?.parent?.label ?? p.value) : '',
    },
    { field: 'label', headerName: '顯示名稱' },
    { field: 'path', headerName: '路由路徑' },
  ];

  includeInactive = signal(false);

  /** 勾選「顯示停用」立即重新查詢（篩選在後端，不能只濾目前這一頁） */
  onIncludeInactiveChange(value: boolean) {
    this.includeInactive.set(value);
    this.fetchGridData();
  }

  protected override filterSignals() {
    return { includeInactive: this.includeInactive };
  }

  protected searchArgs(): Record<string, unknown> {
    return { includeInactive: this.includeInactive() };
  }
}
