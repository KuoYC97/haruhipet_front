import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { TranslateModule } from '@ngx-translate/core';
import { ColDef, ValueFormatterParams } from 'ag-grid-community';
import { QueryBarComponent } from '../../../shared/query/query-bar/query-bar';
import { QueryDateComponent } from '../../../shared/query/query-date/query-date';
import { QueryGridComponent } from '../../../shared/query/query-grid/query-grid';
import { LayoutComponent } from '../../../shared/layout/layout';
import { QuerySuper } from '../../../core/super/query/query-super';
import { graphQlList } from '../../../core/services/graphql/graphql-page';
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
  imports: [
    QueryBarComponent,
    QueryDateComponent,
    QueryGridComponent,
    LayoutComponent,
    MatButtonModule,
    TranslateModule,
  ],
  templateUrl: './appointmentquery.component.html',
})
export class AppointmentQueryComponent extends QuerySuper<AppointmentEntity> {
  protected override titleField: keyof AppointmentEntity = 'appointmentId';
  /**
   * 預約列表（GraphQL `appointments`，後端分頁）。參數規則見後端 repo `docs/contracts/api-conventions.md` §5「列表查詢」。
   * 欄位與 `AppointmentDayService` 的查詢相同，需同步。
   */
  protected listConfig = graphQlList({
    field: 'appointments',
    fields:
      'pk appointmentId petUid apptDate apptTime estMin svcPlace status pet { pk name member { pk name } species { pk name } variety { pk name } } items { pk svcType basicsvc { pk name } extrasvc { pk name } }',
    sortable: ['status', 'apptDate', 'apptTime', 'appointmentId', 'svcPlace', 'estMin'],
  });

  colDefs: ColDef<AppointmentEntity>[] = [
    {
      field: 'status',
      headerName: '狀態',
      maxWidth: 110,
      valueFormatter: (p: ValueFormatterParams<AppointmentEntity, AppointmentStatus>) =>
        p.value ? APPOINTMENT_STATUS_LABEL[p.value] : '',
    },
    { field: 'apptDate', headerName: '預約日期', maxWidth: 130 },
    { field: 'apptTime', headerName: '預約時間', maxWidth: 130 },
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

  /** 日期篩選，預設今天；空字串代表全部（appointment.md 開發前置 2） */
  apptDate = signal(todayString());

  /** 「全部」：清空日期並查詢，未指定排序時由後端依預約日期、預約時間遞增 */
  onAll() {
    this.apptDate.set('');
    this.fetchGridData();
  }

  protected override filterSignals() {
    return { apptDate: this.apptDate };
  }

  protected searchArgs(): Record<string, unknown> {
    // 指定日期時只列該日預約；日期為空字串時不篩選，列出全部（appointment.md D-1）
    const apptDate = this.apptDate();
    return apptDate ? { filters: [{ field: 'apptDate', op: 'EQ', value: apptDate }] } : {};
  }
}
