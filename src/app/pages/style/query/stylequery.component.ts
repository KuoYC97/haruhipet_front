import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ColDef, ValueFormatterParams } from 'ag-grid-community';
import { QueryBarComponent } from '../../../shared/query/query-bar/query-bar';
import { QueryGridComponent } from '../../../shared/query/query-grid/query-grid';
import { QuerySuper } from '../../../core/super/query/query-super';
import { STYLE_LIST } from '../../../models/style.graphql';
import { LayoutComponent } from '../../../shared/layout/layout';
import { StyleEntity, StyleIsMulti, StyleStatus } from '../../../models/style.model';

@Component({
  selector: 'app-stylequery',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [QueryBarComponent, QueryGridComponent, LayoutComponent],
  templateUrl: './stylequery.component.html',
  styleUrl: './stylequery.component.scss',
})
export class StyleQueryComponent extends QuerySuper<StyleEntity> {
  protected listConfig = STYLE_LIST;

  colDefs: ColDef<StyleEntity>[] = [
    {
      field: 'status',
      headerName: '狀態',
      valueFormatter: (p: ValueFormatterParams<StyleEntity, StyleStatus>) => (p.value === 'ACTIVE' ? '啟用' : '停用'),
    },
    { field: 'species.name', headerName: '適用種類' },
    { field: 'seq', headerName: '排序' },
    { field: 'name', headerName: '部位名稱' },
    {
      field: 'isMulti',
      headerName: '選取方式',
      valueFormatter: (p: ValueFormatterParams<StyleEntity, StyleIsMulti>) => (p.value === 'Y' ? '複選' : '單選'),
    },
  ];

  /**
   * 全部部位都顯示（含停用）。預設排序（適用種類、再依排序值）由後端處理：表格一次只能送一個排序欄位給後端，
   * 所以欄位不標預設排序，未點欄位標題時由後端套用。
   */
  protected searchArgs(): Record<string, unknown> {
    return { includeInactive: true };
  }
}
