import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ColDef, ValueFormatterParams } from 'ag-grid-community';
import { QueryBarComponent } from '../../../shared/query/query-bar/query-bar';
import { QueryGridComponent } from '../../../shared/query/query-grid/query-grid';
import { QuerySuper } from '../../../core/super/query/query-super';
import { LayoutComponent } from '../../../shared/layout/layout';
import { AdminEntity, AdminStatus } from '../../../models/admin.model';
import { ADMIN_LIST } from '../../../models/admin.graphql';

@Component({
  selector: 'app-adminquery',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [QueryBarComponent, QueryGridComponent, LayoutComponent],
  templateUrl: './adminquery.component.html',
  styleUrl: './adminquery.component.scss',
})
export class AdminQueryComponent extends QuerySuper<AdminEntity> {
  protected listConfig = ADMIN_LIST;

  keyword = signal('');

  colDefs: ColDef<AdminEntity>[] = [
    { field: 'name', headerName: '使用者名稱' },
    { field: 'account', headerName: '登入帳號', sort: 'asc' },
    {
      field: 'status',
      headerName: '狀態',
      valueFormatter: (p: ValueFormatterParams<AdminEntity, AdminStatus>) => (p.value === 'ACTIVE' ? '啟用' : '停用'),
    },
  ];

  includeInactive = signal(false);

  /** 勾選「顯示停用」立即重新查詢（篩選在後端，不能只濾目前這一頁） */
  onIncludeInactiveChange(value: boolean) {
    this.includeInactive.set(value);
    this.fetchGridData();
  }

  protected searchArgs(): Record<string, unknown> {
    return { keyword: this.keyword().trim() || null, includeInactive: this.includeInactive() };
  }
}
