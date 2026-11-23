import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { provideNativeDateAdapter } from '@angular/material/core';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { TranslateModule } from '@ngx-translate/core';
import { BehaviorSubject, Subject, of } from 'rxjs';
import { AllCommunityModule, ModuleRegistry } from 'ag-grid-community';
import { AppointmentEditComponent } from './appointmentedit.component';
import { ApiService } from '../../../core/services/api/api.service';
import { AppointmentDayService } from '../../../core/services/appointment/appointment-day.service';
import { TabService } from '../../../core/services/tab/tab.service';
import { AppointmentEntity, AppointmentStatus } from '../../../models/appointment.model';

ModuleRegistry.registerModules([AllCommunityModule]);

function stored(status: AppointmentStatus = 'BOOKED'): AppointmentEntity {
  return {
    pk: 'ap-1',
    appointmentId: 'A00001',
    petUid: 'pet-1',
    pet: { pk: 'pet-1', name: '阿寶', speciesUid: 'dog', member: { pk: 'm-1', name: '王小明' } },
    apptDate: '2099-01-01',
    apptTime: '10:00',
    estMin: 60,
    svcPlace: 'S',
    status,
    items: [{ pk: 'it-1', svcType: 'BASIC', basicsvcUid: 'b-1', basicsvc: { pk: 'b-1', name: '洗澡' } }],
    ver: 3,
  };
}

describe('AppointmentEditComponent', () => {
  let fixture: ComponentFixture<AppointmentEditComponent>;
  let component: AppointmentEditComponent;
  let api: { get: jest.Mock; post: jest.Mock; postText: jest.Mock };
  let appointmentDay: { ofDay: jest.Mock };
  let dialog: { open: jest.Mock };
  let query: BehaviorSubject<Record<string, string>>;

  async function setup(status: AppointmentStatus = 'BOOKED', mode = 'b') {
    api = {
      get: jest.fn((url: string) => {
        if (url === 'member/m-1') return of({ pk: 'm-1', name: '王小明', address: '台北市信義區' });
        return of(stored(status));
      }),
      post: jest.fn().mockReturnValue(of({})),
      postText: jest.fn().mockReturnValue(of('')),
    };
    appointmentDay = { ofDay: jest.fn().mockReturnValue(of([])) };
    dialog = { open: jest.fn().mockReturnValue({ afterClosed: () => of(true) }) };
    query = new BehaviorSubject<Record<string, string>>({ mode });

    await TestBed.configureTestingModule({
      imports: [AppointmentEditComponent, NoopAnimationsModule, TranslateModule.forRoot()],
      providers: [
        provideNativeDateAdapter(),
        { provide: ApiService, useValue: api },
        { provide: AppointmentDayService, useValue: appointmentDay },
        {
          provide: TabService,
          useValue: {
            openedTabs: jest.fn().mockReturnValue([]),
            addTab: jest.fn(),
            updateTab: jest.fn(),
            closeTab: jest.fn(),
          },
        },
        { provide: Router, useValue: { url: '/appointment/ap-1', navigate: jest.fn() } },
        { provide: ActivatedRoute, useValue: { params: of({ pk: 'ap-1' }), queryParams: query.asObservable() } },
      ],
    })
      // 子元件（edit-dialog、edit-grid）import 了 MatDialogModule，單靠 providers 會被元件層的真實 MatDialog 蓋過
      .overrideProvider(MatDialog, { useValue: dialog })
      .compileComponents();

    fixture = TestBed.createComponent(AppointmentEditComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  function buttonTexts(): string[] {
    return Array.from(fixture.nativeElement.querySelectorAll('app-edit-bar button') as NodeListOf<HTMLElement>).map(
      (b) =>
        b.textContent
          ?.replace('receipt_long', '')
          .replace('event_busy', '')
          .replace('person_off', '')
          .replace('restore', '')
          .trim() ?? '',
    );
  }

  it('載入後帶出飼主姓名與狀態文字', async () => {
    await setup();

    expect(component.memberName()).toBe('王小明');
    expect(component.statusLabel()).toBe('已預約');
  });

  it('檢視模式 BOOKED 顯示開單、取消預約、標記未到；CANCELLED 且日期未過顯示恢復預約', async () => {
    await setup('BOOKED');
    expect(buttonTexts()).toEqual(expect.arrayContaining(['開單', '取消預約', '標記未到']));

    TestBed.resetTestingModule();
    await setup('CANCELLED');
    expect(buttonTexts()).toContain('恢復預約');
    expect(buttonTexts()).not.toContain('開單');
  });

  it('C-2：非 BOOKED 在編輯模式只有備註可改', async () => {
    await setup('ARRIVED', 'm');

    expect(component.form.controls.rmk.enabled).toBe(true);
    expect(component.form.controls.apptTime.disabled).toBe(true);
    expect(component.form.controls.pet.disabled).toBe(true);
  });

  it('C-5：換成不同物種的毛孩時清空服務項目，並同步 petUid', async () => {
    await setup('BOOKED', 'm');
    expect(component.items.length).toBe(1);

    component.form.controls.pet.setValue({ pk: 'pet-2', name: '咪咪', speciesUid: 'cat' });

    expect(component.items.length).toBe(0);
    expect(component.form.controls.petUid.value).toBe('pet-2');
  });

  it('C-5：換成同物種的毛孩時保留服務項目', async () => {
    await setup('BOOKED', 'm');

    component.form.controls.pet.setValue({ pk: 'pet-3', name: '小白', speciesUid: 'dog' });

    expect(component.items.length).toBe(1);
  });

  it('C-8：切到府時帶入飼主地址並設為必填；切回到店清空地址與距離', async () => {
    await setup('BOOKED', 'm');

    component.form.controls.svcPlace.setValue('H');
    expect(component.form.controls.address.value).toBe('台北市信義區');
    component.form.controls.address.setValue('');
    expect(component.form.controls.address.hasError('required')).toBe(true);

    component.form.patchValue({ address: '新地址', km: 3.5 });
    component.form.controls.svcPlace.setValue('S');
    expect(component.form.controls.address.value).toBeNull();
    expect(component.form.controls.km.value).toBeNull();
    expect(component.form.controls.address.hasError('required')).toBe(false);
  });

  it('未選毛孩時新增服務項目，提示「請先選擇毛孩」且不開窗', async () => {
    await setup('BOOKED', 'm');
    component.form.controls.pet.setValue(null);
    dialog.open.mockClear();

    component.openItemDlg().subscribe((res) => expect(res).toBeNull());

    expect(dialog.open).toHaveBeenCalledTimes(1);
    expect(dialog.open.mock.calls[0][1]).toEqual(
      expect.objectContaining({ data: expect.objectContaining({ message: '請先選擇毛孩' }) }),
    );
  });

  it('C-7：存檔前與當天預約重疊時，提示列出重疊預約', async () => {
    await setup('BOOKED', 'm');
    appointmentDay.ofDay.mockReturnValue(
      of([
        {
          ...stored(),
          pk: 'ap-2',
          appointmentId: 'A00002',
          apptTime: '10:30',
          estMin: 30,
          pet: { pk: 'p', name: '小黑', speciesUid: 'dog' },
        },
      ]),
    );
    dialog.open.mockReturnValue({ afterClosed: () => of(false) });

    component.onSave();

    const message = dialog.open.mock.calls.at(-1)?.[1]?.data?.message as string;
    expect(message).toContain('A00002');
    expect(api.post).not.toHaveBeenCalled();
  });

  it('開單成功後重新載入本預約，並開啟新訂單的編輯頁分頁', async () => {
    await setup('BOOKED');
    api.post.mockReturnValue(of({ pk: 'o-9', svcorderId: 'S00009' }));
    const tabs = TestBed.inject(TabService) as unknown as { addTab: jest.Mock };
    const router = TestBed.inject(Router) as unknown as { navigate: jest.Mock };

    component.openOrder();

    expect(api.post).toHaveBeenCalledWith('svcorder/fromappointment', { pk: 'ap-1', ver: 3 });
    expect(tabs.addTab).toHaveBeenCalledWith(
      expect.objectContaining({ label: '訂單查詢(S00009)', path: '/svcorder/o-9' }),
    );
    expect(router.navigate).toHaveBeenCalledWith(['/svcorder/o-9'], { queryParams: { mode: 'b' } });
  });

  it('C-8：先切到府、後選毛孩時，也帶入新毛孩飼主的地址', async () => {
    await setup('BOOKED', 'm');
    component.form.patchValue({ svcPlace: 'H', address: null });
    component.form.controls.address.setValue(null);

    component.form.controls.pet.setValue({
      pk: 'pet-1',
      name: '阿寶',
      speciesUid: 'dog',
      member: { pk: 'm-1', name: '王小明' },
    });

    expect(component.form.controls.address.value).toBe('台北市信義區');
  });

  it('新增服務項目時，Dialog 類型預設為基本服務', async () => {
    await setup('BOOKED', 'm');

    component.openItemDlg();

    expect(component.dialogForm.controls.svcType.value).toBe('BASIC');
  });

  it('後端標在 petUid 的欄位錯誤，轉標到畫面上的毛孩欄位', async () => {
    await setup('BOOKED', 'm');

    component.form.controls.petUid.setErrors({ server: '毛孩為必填' });

    expect(component.form.controls.pet.errors).toEqual({ server: '毛孩為必填' });
    expect(component.form.controls.pet.touched).toBe(true);
  });

  it('C-7：重疊時只跳一個確認框（訊息列出重疊預約），確定後才存檔', async () => {
    await setup('BOOKED', 'm');
    appointmentDay.ofDay.mockReturnValue(
      of([{ ...stored(), pk: 'ap-2', appointmentId: 'A00002', apptTime: '10:30', estMin: 30 }]),
    );
    api.post.mockReturnValue(of(stored()));
    dialog.open.mockClear();
    dialog.open.mockReturnValue({ afterClosed: () => of(true) });

    component.onSave();

    expect(dialog.open).toHaveBeenCalledTimes(1);
    expect(api.post).toHaveBeenCalledWith('appointment/save', expect.anything());
  });

  it('C-7：查當天預約期間再按儲存，不會重複查詢或開第二個確認框', async () => {
    await setup('BOOKED', 'm');
    const pending = new Subject<unknown>();
    appointmentDay.ofDay.mockReturnValue(pending);

    component.onSave();
    component.onSave();

    expect(appointmentDay.ofDay).toHaveBeenCalledTimes(1);
  });

  it('C-2：鎖定狀態進入編輯、資料重新載入後，服務項目仍維持停用', async () => {
    await setup('ARRIVED', 'm');

    component.loadData('ap-1');

    expect(component.items.disabled).toBe(true);
    expect(component.form.controls.rmk.enabled).toBe(true);
  });

  it('C-2：鎖定狀態下雙擊服務項目不開編輯視窗', async () => {
    await setup('ARRIVED', 'm');
    dialog.open.mockClear();

    component.openItemDlg({ svcType: 'BASIC' }).subscribe((res) => expect(res).toBeNull());

    expect(dialog.open).not.toHaveBeenCalled();
  });
});
