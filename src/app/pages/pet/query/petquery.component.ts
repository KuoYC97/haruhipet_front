import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { QueryBarComponent } from '../../../shared/query/query-bar/query-bar';
import { QueryGridComponent } from '../../../shared/query/query-grid/query-grid';
import { QuerySuper } from '../../../core/super/query/query-super';
import { ColDef, ValueFormatterParams } from 'ag-grid-community';
import { LayoutComponent } from '../../../shared/layout/layout';
import { PetEntity, PetStatus } from '../../../models/pet.model';
import { graphQlList } from '../../../core/services/graphql/graphql-page';

@Component({
  selector: 'app-petquery',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [QueryBarComponent, QueryGridComponent, LayoutComponent],
  templateUrl: './petquery.component.html',
  styleUrl: './petquery.component.scss',
})
export class PetQueryComponent extends QuerySuper<PetEntity> {
  /**
   * 毛孩列表（GraphQL `pets`）。參數規則見後端 repo `docs/contracts/api-conventions.md` §5「列表查詢」。
   *
   * 欄位涵蓋開窗選取後各編輯頁讀取的欄位（`AppointmentPetRef`、`SvcorderPetRef`：`speciesUid`、`varietyUid`、
   * `member.pk`、`variety.fee` 等），增減欄位前先確認那兩處。毛孩開窗（`pet-dialog`）有同樣一份欄位，需同步。
   */
  protected listConfig = graphQlList({
    field: 'pets',
    fields:
      'pk petId name status sex speciesUid varietyUid member { pk memberId name } species { pk speciesId name } variety { pk name fee }',
    sortable: ['status', 'petId', 'name', 'species.name', 'variety.name', 'sex', 'member.name'],
    params: { keyword: 'String', includeInactive: 'Boolean! = false' },
  });

  keyword = signal('');

  colDefs: ColDef<PetEntity>[] = [
    {
      field: 'status',
      headerName: '狀態',
      valueFormatter: (p: ValueFormatterParams<PetEntity, PetStatus>) => (p.value === 'ACTIVE' ? '啟用' : '停用'),
    },
    { field: 'petId', headerName: '毛孩編號' },
    { field: 'name', headerName: '毛孩名稱', sort: 'asc' },
    { field: 'species.name', headerName: '物種' },
    { field: 'variety.name', headerName: '品種' },
    {
      field: 'sex',
      headerName: '性別',
      valueFormatter: (params) => {
        if (params.value === 'M') return '男生';
        if (params.value === 'F') return '女生';
        return params.value;
      },
    },
    { field: 'member.name', headerName: '飼主' },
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
