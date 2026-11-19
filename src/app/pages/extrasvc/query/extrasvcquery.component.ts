import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ColDef, ValueFormatterParams } from 'ag-grid-community';
import { QueryBarComponent } from '../../../shared/query/query-bar/query-bar';
import { QueryGridComponent } from '../../../shared/query/query-grid/query-grid';
import { QuerySuper } from '../../../core/super/query/query-super';
import { LayoutComponent } from '../../../shared/layout/layout';
import { ExtrasvcEntity, ExtrasvcStatus } from '../../../models/extrasvc.model';
import { EXTRASVC_LIST } from '../../../models/extrasvc.graphql';

@Component({
  selector: 'app-extrasvcquery',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [QueryBarComponent, QueryGridComponent, LayoutComponent],
  templateUrl: './extrasvcquery.component.html',
  styleUrl: './extrasvcquery.component.scss',
})
export class ExtrasvcQueryComponent extends QuerySuper<ExtrasvcEntity> {
  protected listConfig = EXTRASVC_LIST;

  colDefs: ColDef<ExtrasvcEntity>[] = [
    {
      field: 'status',
      headerName: '狀態',
      valueFormatter: (p: ValueFormatterParams<ExtrasvcEntity, ExtrasvcStatus>) =>
        p.value === 'ACTIVE' ? '啟用' : '停用',
    },
    { field: 'extrasvcId', headerName: '服務編號', sort: 'asc' },
    { field: 'name', headerName: '服務名稱' },
    { field: 'species.name', headerName: '適用種類' },
  ];

  /** 全部項目都顯示（含停用） */
  protected searchArgs(): Record<string, unknown> {
    return { includeInactive: true };
  }
}
