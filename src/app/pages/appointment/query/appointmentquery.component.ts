import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ColDef, ValueFormatterParams } from 'ag-grid-community';
import { QueryBarComponent } from '../../../shared/query/query-bar/query-bar';
import { QueryGridComponent } from '../../../shared/query/query-grid/query-grid';
import { LayoutComponent } from '../../../shared/layout/layout';
import { QuerySuper } from '../../../core/super/query/query-super';
import { APPOINTMENT_LIST, appointmentDateArgs } from '../../../models/appointment.graphql';
import {
  APPOINTMENT_STATUS_LABEL,
  AppointmentEntity,
  AppointmentItemEntity,
  AppointmentStatus,
  SVC_PLACE_LABEL,
  SvcPlace,
  itemSvcName,
} from '../../../models/appointment.model';
import { todayString } from '../../../shared/utils/date';

@Component({
  selector: 'app-appointmentquery',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [QueryBarComponent, QueryGridComponent, LayoutComponent],
  templateUrl: './appointmentquery.component.html',
})
export class AppointmentQueryComponent extends QuerySuper<AppointmentEntity> {
  protected override titleField: keyof AppointmentEntity = 'appointmentId';
  protected listConfig = APPOINTMENT_LIST;

  colDefs: ColDef<AppointmentEntity>[] = [
    {
      field: 'status',
      headerName: '狀態',
      maxWidth: 110,
      valueFormatter: (p: ValueFormatterParams<AppointmentEntity, AppointmentStatus>) =>
        p.value ? APPOINTMENT_STATUS_LABEL[p.value] : '',
    },
    { field: 'apptTime', headerName: '預約時間', maxWidth: 130, sort: 'asc' },
    { field: 'appointmentId', headerName: '預約編號', maxWidth: 130 },
    { field: 'pet.name', headerName: '毛孩' },
    { field: 'pet.member.name', headerName: '飼主' },
    { field: 'pet.species.name', headerName: '物種', maxWidth: 100 },
    {
      field: 'svcPlace',
      headerName: '地點',
      maxWidth: 90,
      valueFormatter: (p: ValueFormatterParams<AppointmentEntity, SvcPlace>) =>
        p.value ? SVC_PLACE_LABEL[p.value] : '',
    },
    { field: 'estMin', headerName: '預估(分)', maxWidth: 100 },
    {
      field: 'items',
      headerName: '服務項目',
      valueFormatter: (p: ValueFormatterParams<AppointmentEntity, AppointmentItemEntity[]>) =>
        (p.value ?? []).map(itemSvcName).join('、'),
    },
  ];

  /** 日期篩選，預設今天（appointment.md 開發前置 2） */
  apptDate = signal(todayString());

  protected searchArgs(): Record<string, unknown> {
    return appointmentDateArgs(this.apptDate());
  }
}
