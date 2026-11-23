import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ColDef, ValueFormatterParams } from 'ag-grid-community';
import { QueryBarComponent } from '../../../shared/query/query-bar/query-bar';
import { QueryGridComponent } from '../../../shared/query/query-grid/query-grid';
import { QuerySuper } from '../../../core/super/query/query-super';
import { LayoutComponent } from '../../../shared/layout/layout';
import { formatAmount } from '../../../shared/pipes/amount/amount';
import { HomevisitEntity, HomevisitStatus } from '../../../models/homevisit.model';
import { graphQlList } from '../../../core/services/graphql/graphql-page';

@Component({
  selector: 'app-homevisitquery',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [QueryBarComponent, QueryGridComponent, LayoutComponent],
  templateUrl: './homevisitquery.component.html',
  styleUrl: './homevisitquery.component.scss',
})
export class HomevisitQueryComponent extends QuerySuper<HomevisitEntity> {
  /** 到府費率列表（GraphQL `homevisits`）。參數規則見後端 repo `docs/contracts/api-conventions.md` §5「列表查詢」。 */
  protected listConfig = graphQlList({
    field: 'homevisits',
    fields: 'pk kmMin kmMax fee status',
    sortable: ['status', 'kmMin', 'kmMax', 'fee'],
    params: { includeInactive: 'Boolean! = false' },
  });

  protected override titleField: keyof HomevisitEntity = 'kmMax';

  colDefs: ColDef<HomevisitEntity>[] = [
    {
      field: 'status',
      headerName: '狀態',
      valueFormatter: (p: ValueFormatterParams<HomevisitEntity, HomevisitStatus>) =>
        p.value === 'ACTIVE' ? '啟用' : '停用',
    },
    { field: 'kmMin', headerName: '距離下限(km)', sort: 'asc' },
    { field: 'kmMax', headerName: '距離上限(km)' },
    {
      field: 'fee',
      headerName: '單趟費用',
      type: 'rightAligned',
      valueFormatter: (p: ValueFormatterParams<HomevisitEntity, number>) => formatAmount(p.value),
    },
  ];

  /** 全部列都顯示（含停用） */
  protected searchArgs(): Record<string, unknown> {
    return { includeInactive: true };
  }
}
