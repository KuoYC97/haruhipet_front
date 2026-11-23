import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ColDef, ValueFormatterParams } from 'ag-grid-community';
import { QueryBarComponent } from '../../../shared/query/query-bar/query-bar';
import { QueryDateComponent } from '../../../shared/query/query-date/query-date';
import { QueryGridComponent } from '../../../shared/query/query-grid/query-grid';
import { LayoutComponent } from '../../../shared/layout/layout';
import { QuerySuper } from '../../../core/super/query/query-super';
import { formatAmount } from '../../../shared/pipes/amount/amount';
import { todayString } from '../../../shared/utils/date';
import { PAY_METHOD_LABEL, PayMethod, formatDateTime, svcorderStatusLabel } from '../../../models/svcorder.model';
import { SVCORDER_LIST, SvcorderRow, svcorderDateArgs } from '../../../models/svcorder.graphql';

@Component({
  selector: 'app-svcorderquery',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [QueryBarComponent, QueryDateComponent, QueryGridComponent, LayoutComponent],
  templateUrl: './svcorderquery.component.html',
})
export class SvcorderQueryComponent extends QuerySuper<SvcorderRow> {
  protected override titleField: keyof SvcorderRow = 'svcorderId';
  protected listConfig = SVCORDER_LIST;

  colDefs: ColDef<SvcorderRow>[] = [
    {
      headerName: '狀態',
      maxWidth: 110,
      valueGetter: (p) => (p.data ? svcorderStatusLabel(p.data.status, p.data.notifyTime) : ''),
    },
    {
      field: 'createTime',
      headerName: '開單時間',
      maxWidth: 130,
      sort: 'asc',
      valueFormatter: (p: ValueFormatterParams<SvcorderRow, string>) => formatDateTime(p.value, true),
    },
    { field: 'svcorderId', headerName: '訂單編號', maxWidth: 130 },
    {
      headerName: '來源預約',
      maxWidth: 130,
      valueGetter: (p) => p.data?.appointment?.appointmentId ?? '現場',
    },
    { field: 'pet.name', headerName: '毛孩' },
    { field: 'member.name', headerName: '飼主' },
    {
      field: 'isNew',
      headerName: '新客',
      maxWidth: 90,
      valueFormatter: (p: ValueFormatterParams<SvcorderRow, string>) => (p.value === 'Y' ? '新客' : ''),
    },
    {
      field: 'totalAmount',
      headerName: '應收總額',
      type: 'rightAligned',
      valueFormatter: (p: ValueFormatterParams<SvcorderRow, number>) => formatAmount(p.value),
    },
    {
      field: 'payMethod',
      headerName: '付款方式',
      maxWidth: 110,
      valueFormatter: (p: ValueFormatterParams<SvcorderRow, PayMethod | null>) =>
        p.value ? PAY_METHOD_LABEL[p.value] : '',
    },
  ];

  /** 日期篩選，預設今天（svcorder.md D-1「搜尋」） */
  orderDate = signal(todayString());

  protected searchArgs(): Record<string, unknown> {
    return svcorderDateArgs(this.orderDate());
  }
}
