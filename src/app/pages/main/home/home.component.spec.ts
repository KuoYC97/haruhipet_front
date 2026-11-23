import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslateModule } from '@ngx-translate/core';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { Router } from '@angular/router';
import { NEVER, of, throwError } from 'rxjs';

import { HomeComponent } from './home.component';
import { AppointmentDayService } from '../../../core/services/appointment/appointment-day.service';
import { TabService } from '../../../core/services/tab/tab.service';
import { AppointmentEntity } from '../../../models/appointment.model';

const MOCK_LIST: AppointmentEntity[] = [
  {
    pk: 'p2',
    appointmentId: 'A002',
    petUid: 'pet2',
    pet: { pk: 'pet2', name: '拿鐵', speciesUid: 's2', species: { name: '狗' } },
    apptDate: '2026-11-06',
    apptTime: '10:30:00',
    svcPlace: 'S',
    status: 'ARRIVED',
    items: [{ svcType: 'BASIC', basicsvc: { pk: 'b1', name: '大修' } }],
  },
  {
    pk: 'p1',
    appointmentId: 'A001',
    petUid: 'pet1',
    pet: { pk: 'pet1', name: '阿寶', speciesUid: 's1', species: { name: '狗' }, variety: { name: '黃金獵犬' } },
    apptDate: '2026-11-06',
    apptTime: '09:00',
    svcPlace: 'S',
    status: 'BOOKED',
    items: [
      { svcType: 'BASIC', basicsvc: { pk: 'b2', name: '洗澡' } },
      { svcType: 'EXTRA', extrasvc: { pk: 'e1', name: '剪指甲' } },
    ],
  },
];

describe('HomeComponent', () => {
  let component: HomeComponent;
  let fixture: ComponentFixture<HomeComponent>;
  let appointmentDay: { ofDay: jest.Mock };
  let tabService: { addTab: jest.Mock };
  let router: { navigate: jest.Mock };

  beforeEach(async () => {
    appointmentDay = { ofDay: jest.fn().mockReturnValue(of(MOCK_LIST)) };
    tabService = { addTab: jest.fn() };
    router = { navigate: jest.fn() };

    await TestBed.configureTestingModule({
      imports: [HomeComponent, TranslateModule.forRoot(), NoopAnimationsModule],
      providers: [
        { provide: AppointmentDayService, useValue: appointmentDay },
        { provide: TabService, useValue: tabService },
        { provide: Router, useValue: router },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(HomeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('依選取日期查詢預約列表', () => {
    component.selectDate(new Date(2026, 10, 6));
    fixture.detectChanges();
    expect(appointmentDay.ofDay).toHaveBeenLastCalledWith('2026-11-06');
  });

  it('列表依時間排序並組出服務名稱', () => {
    const rows = component.rows();
    expect(rows.map((r) => r.time)).toEqual(['09:00', '10:30']);
    expect(rows[0].service).toBe('洗澡、剪指甲');
    expect(rows[0].breed).toBe('黃金獵犬');
    expect(rows[1].breed).toBe('狗');
    expect(rows.map((r) => r.statusKey)).toEqual(['home.status_booked', 'home.status_arrived']);
  });

  it('總數與各狀態筆數', () => {
    expect(component.total()).toBe(2);
    expect(component.listCount()).toBe(2);
    const counts = Object.fromEntries(component.statusCounts().map((s) => [s.status, s.count]));
    expect(counts).toEqual({ BOOKED: 1, ARRIVED: 1, NO_SHOW: 0, CANCELLED: 0 });
  });

  it('週列為選取日所在的週（日～六）', () => {
    component.selectDate(new Date(2026, 10, 6));
    const week = component.week();
    expect(week.map((d) => d.day)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(week.find((d) => d.selected)?.day).toBe(6);
  });

  it('點擊預約開啟檢視頁籤', () => {
    component.openAppointment(component.rows()[0]);
    expect(tabService.addTab).toHaveBeenCalledWith(
      expect.objectContaining({ path: '/appointment/p1', queryParams: { mode: 'b' } }),
    );
    expect(router.navigate).toHaveBeenCalledWith(['/appointment/p1'], { queryParams: { mode: 'b' } });
  });

  it('列表單擊即開啟檢視頁籤', () => {
    fixture.detectChanges();
    const row: HTMLElement = fixture.nativeElement.querySelector('.schedule-row');
    row.click();
    expect(tabService.addTab).toHaveBeenCalledTimes(1);
  });

  it('總數不含取消與未到，列表筆數含全部', () => {
    appointmentDay.ofDay.mockReturnValue(
      of<AppointmentEntity[]>([
        { ...MOCK_LIST[0], pk: 'x1', status: 'CANCELLED' },
        { ...MOCK_LIST[0], pk: 'x2', status: 'NO_SHOW' },
        { ...MOCK_LIST[1], pk: 'x3', status: 'BOOKED' },
      ]),
    );
    component.selectDate(new Date(2026, 10, 8));
    fixture.detectChanges();
    expect(component.total()).toBe(1);
    expect(component.listCount()).toBe(3);
  });

  it('查詢中顯示載入中，不顯示空狀態', () => {
    appointmentDay.ofDay.mockReturnValue(NEVER);
    component.selectDate(new Date(2026, 10, 9));
    fixture.detectChanges();
    expect(component.loadState()).toBe('loading');
    expect(fixture.nativeElement.querySelector('.schedule-row')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('home.loading');
    expect(fixture.nativeElement.textContent).not.toContain('home.empty');
  });

  it('查詢失敗顯示載入失敗，不顯示空狀態', () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    appointmentDay.ofDay.mockReturnValue(throwError(() => new Error('500')));
    component.selectDate(new Date(2026, 10, 10));
    fixture.detectChanges();
    expect(component.loadState()).toBe('error');
    expect(fixture.nativeElement.textContent).toContain('home.load_error');
    expect(fixture.nativeElement.textContent).not.toContain('home.empty');
  });

  it('查無預約時顯示空狀態', () => {
    appointmentDay.ofDay.mockReturnValue(of([]));
    component.selectDate(new Date(2026, 10, 7));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.empty')).not.toBeNull();
  });
});
