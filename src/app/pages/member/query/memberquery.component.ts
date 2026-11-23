import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { QueryBarComponent } from '../../../shared/query/query-bar/query-bar';
import { QueryGridComponent } from '../../../shared/query/query-grid/query-grid';
import { QuerySuper } from '../../../core/super/query/query-super';
import { ColDef, ValueFormatterParams } from 'ag-grid-community';
import { LayoutComponent } from '../../../shared/layout/layout';
import { MemberEntity, MemberStatus } from '../../../models/member.model';
import { graphQlList } from '../../../core/services/graphql/graphql-page';

@Component({
  selector: 'app-memberquery',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [QueryBarComponent, QueryGridComponent, LayoutComponent],
  templateUrl: './memberquery.component.html',
  styleUrl: './memberquery.component.scss',
})
export class MemberQueryComponent extends QuerySuper<MemberEntity> {
  /** 會員查詢頁（GraphQL `members`，後端分頁）。參數規則見後端 repo `docs/contracts/api-conventions.md` §5「列表查詢」。 */
  protected listConfig = graphQlList({
    field: 'members',
    fields: 'pk memberId name mobilePhone phone status',
    sortable: ['status', 'memberId', 'name', 'mobilePhone'],
    params: { keyword: 'String', includeInactive: 'Boolean! = false' },
  });

  keyword = signal('');

  colDefs: ColDef<MemberEntity>[] = [
    {
      field: 'status',
      headerName: '狀態',
      maxWidth: 150,
      valueFormatter: (p: ValueFormatterParams<MemberEntity, MemberStatus>) => (p.value === 'ACTIVE' ? '啟用' : '停用'),
    },
    { field: 'memberId', headerName: '會員編號', maxWidth: 150, sort: 'asc' },
    { field: 'name', headerName: '會員名稱', maxWidth: 200 },
    { field: 'mobilePhone', headerName: '手機' },
  ];

  includeInactive = signal(false);

  /** 勾選「顯示停用」立即重新查詢（篩選在後端，不能只濾目前這一頁） */
  onIncludeInactiveChange(value: boolean) {
    this.includeInactive.set(value);
    this.fetchGridData();
  }

  protected override filterSignals() {
    return { keyword: this.keyword, includeInactive: this.includeInactive };
  }

  protected searchArgs(): Record<string, unknown> {
    return { keyword: this.keyword().trim() || null, includeInactive: this.includeInactive() };
  }
}
