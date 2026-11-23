import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ColDef, ValueFormatterParams } from 'ag-grid-community';
import { QueryBarComponent } from '../../../shared/query/query-bar/query-bar';
import { QueryGridComponent } from '../../../shared/query/query-grid/query-grid';
import { QuerySuper } from '../../../core/super/query/query-super';
import { LayoutComponent } from '../../../shared/layout/layout';
import { SpeciesEntity, SpeciesStatus } from '../../../models/species.model';
import { graphQlList } from '../../../core/services/graphql/graphql-page';

@Component({
  selector: 'app-speciesquery',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [QueryBarComponent, QueryGridComponent, LayoutComponent],
  templateUrl: './speciesquery.component.html',
  styleUrl: './speciesquery.component.scss',
})
export class SpeciesQueryComponent extends QuerySuper<SpeciesEntity> {
  /** 種類查詢頁（GraphQL `speciesPage`，後端分頁）。參數規則見後端 repo `docs/contracts/api-conventions.md` §5「列表查詢」。 */
  protected listConfig = graphQlList({
    field: 'speciesPage',
    fields: 'pk speciesId name status',
    sortable: ['status', 'speciesId', 'name'],
    params: { keyword: 'String', includeInactive: 'Boolean! = false' },
  });

  colDefs: ColDef<SpeciesEntity>[] = [
    {
      field: 'status',
      headerName: '狀態',
      valueFormatter: (p: ValueFormatterParams<SpeciesEntity, SpeciesStatus>) =>
        p.value === 'ACTIVE' ? '啟用' : '停用',
    },
    { field: 'speciesId', headerName: '種類代碼', sort: 'asc' },
    { field: 'name', headerName: '種類名稱' },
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
