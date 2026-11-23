import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ColDef, ValueFormatterParams } from 'ag-grid-community';
import { QueryBarComponent } from '../../../shared/query/query-bar/query-bar';
import { QueryGridComponent } from '../../../shared/query/query-grid/query-grid';
import { QuerySuper } from '../../../core/super/query/query-super';
import { LayoutComponent } from '../../../shared/layout/layout';
import { CodeEntity, CodeStatus } from '../../../models/code.model';
import { graphQlList } from '../../../core/services/graphql/graphql-page';

@Component({
  selector: 'app-codequery',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [QueryBarComponent, QueryGridComponent, LayoutComponent],
  templateUrl: './codequery.component.html',
  styleUrl: './codequery.component.scss',
})
export class CodeQueryComponent extends QuerySuper<CodeEntity> {
  /** 共用代碼類別列表（GraphQL `codes`）。參數規則見後端 repo `docs/contracts/api-conventions.md` §5「列表查詢」。 */
  protected listConfig = graphQlList({
    field: 'codes',
    fields: 'pk codeId name status',
    sortable: ['status', 'codeId', 'name'],
    params: { keyword: 'String', includeInactive: 'Boolean! = false' },
  });

  colDefs: ColDef<CodeEntity>[] = [
    {
      field: 'status',
      headerName: '狀態',
      valueFormatter: (p: ValueFormatterParams<CodeEntity, CodeStatus>) => (p.value === 'ACTIVE' ? '啟用' : '停用'),
    },
    { field: 'codeId', headerName: '類別代碼', sort: 'asc' },
    { field: 'name', headerName: '類別名稱' },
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
