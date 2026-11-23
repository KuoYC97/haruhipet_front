import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { NgTemplateOutlet } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { TagModule } from 'primeng/tag';
import { DrawerModule } from 'primeng/drawer';
import { DatePickerModule } from 'primeng/datepicker';
import { TabService } from '../../../core/services/tab/tab.service';
import { AppointmentEntity, AppointmentStatus, itemSvcName } from '../../../models/appointment.model';
import { AppointmentDayService } from '../../../core/services/appointment/appointment-day.service';
import { toDateString } from '../../../shared/utils/date';

type TagSeverity = 'success' | 'info' | 'warn' | 'danger';

const STATUS_SEVERITY: Record<AppointmentStatus, TagSeverity> = {
  BOOKED: 'info',
  ARRIVED: 'success',
  NO_SHOW: 'warn',
  CANCELLED: 'danger',
};

/** 總數卡小統計的顯示順序 */
const STATUS_ORDER: AppointmentStatus[] = ['BOOKED', 'ARRIVED', 'NO_SHOW', 'CANCELLED'];

/** 列入總數的狀態 */
const ACTIVE_STATUSES: AppointmentStatus[] = ['BOOKED', 'ARRIVED'];

/** 狀態的 i18n key */
const statusKey = (status: AppointmentStatus) => `home.status_${status.toLowerCase()}`;

type ListState = { state: 'loading' } | { state: 'error' } | { state: 'ok'; list: AppointmentEntity[] };

export interface ScheduleRow {
  pk?: string;
  appointmentId?: string;
  time: string;
  petName: string;
  breed: string;
  service: string;
  statusKey: string;
  severity: TagSeverity;
}

@Component({
  selector: 'app-home',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgTemplateOutlet,
    MatButtonModule,
    MatIconModule,
    FormsModule,
    TranslateModule,
    TagModule,
    DrawerModule,
    DatePickerModule,
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
  host: { class: 'block h-full' },
})
export class HomeComponent {
  private appointmentDay = inject(AppointmentDayService);
  private tabService = inject(TabService);
  private router = inject(Router);

  readonly selectedDate = signal<Date>(new Date());
  readonly calendarOpen = signal(false);

  /** 依選取日期查詢預約；切換日期時 switchMap 取消前一次請求，並先回到載入中 */
  private readonly listState = toSignal(
    toObservable(this.selectedDate).pipe(
      switchMap((date) =>
        this.appointmentDay.ofDay(toDateString(date)).pipe(
          map((list): ListState => ({ state: 'ok', list })),
          catchError((err) => {
            console.error('Home appointment list error:', err);
            return of<ListState>({ state: 'error' });
          }),
          startWith<ListState>({ state: 'loading' }),
        ),
      ),
    ),
    { initialValue: { state: 'loading' } as ListState },
  );

  readonly loadState = computed(() => this.listState().state);

  private readonly appointments = computed(() => {
    const s = this.listState();
    return s.state === 'ok' ? s.list : [];
  });

  readonly rows = computed<ScheduleRow[]>(() =>
    [...this.appointments()]
      .sort((a, b) => a.apptTime.localeCompare(b.apptTime))
      .map((a) => ({
        pk: a.pk,
        appointmentId: a.appointmentId,
        time: a.apptTime.slice(0, 5),
        petName: a.pet?.name ?? '',
        breed: a.pet?.variety?.name ?? a.pet?.species?.name ?? '',
        service: (a.items ?? []).map(itemSvcName).filter(Boolean).join('、'),
        statusKey: statusKey(a.status),
        severity: STATUS_SEVERITY[a.status],
      })),
  );

  /** 列表筆數（含取消／未到） */
  readonly listCount = computed(() => this.appointments().length);

  /** 總數卡：只算有效預約 */
  readonly total = computed(() => this.appointments().filter((a) => ACTIVE_STATUSES.includes(a.status)).length);

  readonly statusCounts = computed(() => {
    const list = this.appointments();
    return STATUS_ORDER.map((status) => ({
      status,
      labelKey: statusKey(status),
      count: list.filter((a) => a.status === status).length,
    }));
  });

  readonly dateParts = computed(() => {
    const d = this.selectedDate();
    return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate(), wd: d.getDay() };
  });

  /** 手機版週列：選取日所在的週（日～六） */
  readonly week = computed(() => {
    const d = this.selectedDate();
    const selectedKey = toDateString(d);
    return Array.from({ length: 7 }, (_, i) => {
      const date = new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay() + i);
      const key = toDateString(date);
      return { date, key, weekday: i, day: date.getDate(), month: date.getMonth() + 1, selected: key === selectedKey };
    });
  });

  readonly weekOfMonth = computed(() => {
    const d = this.selectedDate();
    const firstWeekday = new Date(d.getFullYear(), d.getMonth(), 1).getDay();
    return { m: d.getMonth() + 1, w: Math.ceil((d.getDate() + firstWeekday) / 7) };
  });

  selectDate(date: Date | null): void {
    if (!date) return;
    this.selectedDate.set(date);
    this.calendarOpen.set(false);
  }

  openNew(): void {
    this.openAppointmentTab('add', 'a', '新增');
  }

  openAppointment(row: ScheduleRow): void {
    if (!row.pk) return;
    this.openAppointmentTab(row.pk, 'b', row.appointmentId ?? row.pk);
  }

  /** 與 QuerySuper.onAdd / onRowDoubleClicked 相同的開頁籤方式 */
  private openAppointmentTab(target: string, mode: 'a' | 'b', suffix: string): void {
    const path = `/appointment/${target}`;
    this.tabService.addTab({
      label: `home.appointment_tab(${suffix})`,
      icon: 'edit_note',
      path,
      queryParams: { mode },
      time: Date.now(),
      type: 'edit',
    });
    this.router.navigate([path], { queryParams: { mode } });
  }
}
