import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ColDef, ValueFormatterParams } from 'ag-grid-community';
import { QueryBarComponent } from '../../../shared/query/query-bar/query-bar';
import { QueryGridComponent } from '../../../shared/query/query-grid/query-grid';
import { QuerySuper } from '../../../core/super/query/query-super';
import { LayoutComponent } from '../../../shared/layout/layout';
import { BasicsvcEntity, BasicsvcStatus } from '../../../models/basicsvc.model';
import { graphQlList } from '../../../core/services/graphql/graphql-page';

@Component({
  selector: 'app-basicsvcquery',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [QueryBarComponent, QueryGridComponent, LayoutComponent],
  templateUrl: './basicsvcquery.component.html',
  styleUrl: './basicsvcquery.component.scss',
})
export class BasicsvcQueryComponent extends QuerySuper<BasicsvcEntity> {
  /** 基本服務查詢頁（GraphQL `basicsvcs`，後端分頁）。參數規則見後端 repo `docs/contracts/api-conventions.md` §5「列表查詢」。 */
  protected listConfig = graphQlList({
    field: 'basicsvcs',
    fields: 'pk basicsvcId name speciesUid status species { pk name }',
    sortable: ['status', 'basicsvcId', 'name', 'species.name'],
    params: { keyword: 'String', includeInactive: 'Boolean! = false' },
  });

  colDefs: ColDef<BasicsvcEntity>[] = [
    {
      field: 'status',
      headerName: '狀態',
      valueFormatter: (p: ValueFormatterParams<BasicsvcEntity, BasicsvcStatus>) =>
        p.value === 'ACTIVE' ? '啟用' : '停用',
    },
    { field: 'basicsvcId', headerName: '服務編號', sort: 'asc' },
    { field: 'name', headerName: '服務名稱' },
    { field: 'species.name', headerName: '適用種類' },
  ];

  /** 全部項目都顯示（含停用） */
  protected searchArgs(): Record<string, unknown> {
    return { includeInactive: true };
  }
}
