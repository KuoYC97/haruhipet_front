import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { TranslateModule } from '@ngx-translate/core';
import { Subject, of } from 'rxjs';
import { AllCommunityModule, ModuleRegistry } from 'ag-grid-community';
import { SvcorderEditComponent } from './svcorderedit.component';
import { ApiService } from '../../../core/services/api/api.service';
import { TabService } from '../../../core/services/tab/tab.service';
import { SvcorderEntity, SvcorderItemEntity, SvcorderStatus } from '../../../models/svcorder.model';
import { Apollo } from 'apollo-angular';
import { print } from 'graphql';

ModuleRegistry.registerModules([AllCommunityModule]);

const dogPet = {
  pk: 'pet-1',
  name: '阿寶',
  speciesUid: 'dog',
  varietyUid: 'v-1',
  variety: { pk: 'v-1', name: '貴賓', fee: 200 },
  member: { pk: 'm-1', name: '王小明' },
};

function stored(status: SvcorderStatus = 'OPEN', extra: Partial<SvcorderEntity> = {}): SvcorderEntity {
  return {
    pk: 'o-1',
    svcorderId: 'S00001',
    appointmentUid: null,
    appointment: null,
    petUid: 'pet-1',
    pet: dogPet,
    memberUid: 'm-1',
    member: { pk: 'm-1', name: '王小明' },
    orderDate: '2026-10-16',
    notifyTime: null,
    isNew: 'N',
    status,
    totalAmount: 800,
    discount: 0,
    payMethod: null,
    items: [
      {
        pk: 'it-1',
        itemType: 'BASIC',
        basicsvcUid: 'b-1',
        basicsvc: { pk: 'b-1', name: '洗澡' },
        svcName: '洗澡',
        price: 800,
        qty: 1,
      },
    ],
    styles: [{ pk: 's-1', styleItemUid: '3mm' }],
    ver: 2,
    ...extra,
  };
}

const styleList = [
  {
    pk: 'len',
    speciesUid: 'dog',
    name: '長度',
    isMulti: 'N',
    seq: 1,
    status: 'ACTIVE',
    items: [
      { pk: '3mm', name: '3mm', seq: 1, status: 'ACTIVE' },
      { pk: '5mm', name: '5mm', seq: 2, status: 'ACTIVE' },
    ],
  },
  {
    pk: 'sp',
    speciesUid: 'dog',
    name: '特殊',
    isMulti: 'Y',
    seq: 2,
    status: 'ACTIVE',
    items: [{ pk: 'bow', name: '蝴蝶結', seq: 1, status: 'ACTIVE' }],
  },
  {
    pk: 'old',
    speciesUid: 'dog',
    name: '停用部位',
    isMulti: 'N',
    seq: 3,
    status: 'INACTIVE',
    items: [{ pk: 'retro', name: '復古款', seq: 1, status: 'ACTIVE' }],
  },
];

describe('SvcorderEditComponent', () => {
  let fixture: ComponentFixture<SvcorderEditComponent>;
  let component: SvcorderEditComponent;
  let api: { get: jest.Mock; post: jest.Mock; postText: jest.Mock };
  let dialog: { open: jest.Mock };
  let dialogResult: unknown;
  let styleQuery: jest.Mock;

  async function setup(status: SvcorderStatus = 'OPEN', mode = 'b', extra: Partial<SvcorderEntity> = {}) {
    api = {
      get: jest.fn((url: string) => {
        if (url === 'svcorder/create')
          return of({
            pet: { pk: 'pet-2', name: '咪咪', speciesUid: 'cat', member: { pk: 'm-2', name: '李大華' } },
            member: { pk: 'm-2', name: '李大華' },
            memberUid: 'm-2',
            isNew: 'Y',
            styles: [],
          });
        if (url === 'svcorder/suggestprice') return of({ price: 650 });
        return of(stored(status, extra));
      }),
      post: jest.fn().mockReturnValue(of(stored(status, extra))),
      postText: jest.fn().mockReturnValue(of('')),
    };
    dialogResult = true;
    styleQuery = jest.fn(() => of({ data: { styleOptions: styleList } }));
    dialog = { open: jest.fn(() => ({ afterClosed: () => of(dialogResult) })) };

    await TestBed.configureTestingModule({
      imports: [SvcorderEditComponent, NoopAnimationsModule, TranslateModule.forRoot()],
      providers: [
        { provide: ApiService, useValue: api },
        { provide: Apollo, useValue: { query: styleQuery } },
        {
          provide: TabService,
          useValue: {
            openedTabs: jest.fn().mockReturnValue([]),
            addTab: jest.fn(),
            updateTab: jest.fn(),
            closeTab: jest.fn(),
          },
        },
        { provide: Router, useValue: { url: '/svcorder/o-1', navigate: jest.fn() } },
        { provide: ActivatedRoute, useValue: { params: of({ pk: 'o-1' }), queryParams: of({ mode }) } },
      ],
    })
      // 子元件（edit-dialog、edit-grid）import 了 MatDialogModule，單靠 providers 會被元件層的真實 MatDialog 蓋過
      .overrideProvider(MatDialog, { useValue: dialog })
      .compileComponents();

    fixture = TestBed.createComponent(SvcorderEditComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    // 資料載入後造型部位改變，重建造型表單的 effect 要再一輪變更偵測才執行
    fixture.detectChanges();
  }

  function buttonTexts(): string[] {
    return Array.from(fixture.nativeElement.querySelectorAll('app-edit-bar button') as NodeListOf<HTMLElement>).map(
      (b) => b.textContent?.trim() ?? '',
    );
  }

  it('載入造型部位與選項：查詢 styleOptions 並取回部位與選項欄位', async () => {
    await setup();

    expect(styleQuery).toHaveBeenCalledTimes(1);
    const text = print(styleQuery.mock.calls[0][0].query).replace(/[\s,]/g, '');
    expect(text).toContain('styleOptions{pkspeciesUidnameisMultiseqstatusitems{pknameseqstatus}}');
  });

  it('C-2：服務中顯示通知取件、結帳、取消訂單；待取件不再顯示通知取件；已結帳不顯示', async () => {
    await setup('OPEN');
    expect(buttonTexts().join()).toEqual(expect.stringContaining('通知取件'));
    expect(component.statusLabel()).toBe('服務中');

    TestBed.resetTestingModule();
    await setup('OPEN', 'b', { notifyTime: '2026-10-16T15:30:00' });
    expect(buttonTexts().join()).not.toContain('通知取件');
    expect(buttonTexts().join()).toContain('結帳');
    expect(component.statusLabel()).toBe('待取件');
    expect(component.notifyTimeLabel()).toBe('2026-10-16 15:30');

    TestBed.resetTestingModule();
    await setup('COMPLETED');
    expect(buttonTexts().join()).not.toContain('結帳');
  });

  it('C-2：已結帳在編輯模式只有備註與造型可改', async () => {
    await setup('COMPLETED', 'm');

    expect(component.form.controls.rmk.enabled).toBe(true);
    expect(component.form.controls.styles.enabled).toBe(true);
    expect(component.items.disabled).toBe(true);
    expect(component.form.controls.discount.disabled).toBe(true);
  });

  it('進入編輯模式（表單 enable 重發相同值）不會被當成換毛孩，造型與新客不被預設值覆蓋', async () => {
    await setup('OPEN', 'm');

    expect(api.get).not.toHaveBeenCalledWith('svcorder/create', expect.anything());
    expect(component.form.controls.styles.value).toEqual([{ pk: 's-1', styleItemUid: '3mm' }]);
    expect(component.form.controls.isNew.value).toBe('N');
  });

  it('C-3：從預約開的單，毛孩唯讀', async () => {
    await setup('OPEN', 'm', { appointmentUid: 'ap-1', appointment: { pk: 'ap-1', appointmentId: 'A00001' } });

    expect(component.form.controls.pet.disabled).toBe(true);
    expect(component.appointmentLabel()).toBe('A00001');
  });

  it('C-3：換成不同物種的毛孩時，以 /create 帶出飼主、新客、造型，並清空基本服務等明細', async () => {
    await setup('OPEN', 'm');

    component.form.controls.pet.setValue({ pk: 'pet-2', name: '咪咪', speciesUid: 'cat' });

    expect(api.get).toHaveBeenCalledWith('svcorder/create', { params: { petUid: 'pet-2' } });
    expect(component.items.length).toBe(0);
    expect(component.memberName()).toBe('李大華');
    expect(component.form.controls.isNew.value).toBe('Y');
    expect(component.form.controls.petUid.value).toBe('pet-2');
  });

  it('C-6：新增第一筆基本服務後自動加入品種加費', async () => {
    await setup('OPEN', 'm');
    component.items.clear();
    dialogResult = { itemType: 'BASIC', basicsvcUid: 'b-1', svcName: '洗澡', price: 800, qty: 1 };

    component
      .openItemDlg()
      .subscribe((res) => component.items.push(component.createItemGroup(res as SvcorderItemEntity)));

    const types = component.items.getRawValue().map((i: SvcorderItemEntity) => i.itemType);
    expect(types).toEqual(['BASIC', 'VARIETYFEE']);
    expect(component.items.at(1).value.price).toBe(200);
  });

  it('C-4：在明細 Dialog 選定基本服務時帶入名稱與建議價；開啟既有列時不重查', async () => {
    await setup('OPEN', 'm');

    component.dialogForm.controls.basicsvc.setValue({ pk: 'b-2', name: '剪毛' });
    expect(api.get).toHaveBeenCalledWith('svcorder/suggestprice', {
      params: { petUid: 'pet-1', itemType: 'BASIC', svcUid: 'b-2' },
    });
    expect(component.dialogForm.controls.svcName.value).toBe('剪毛');
    expect(component.dialogForm.controls.price.value).toBe(650);

    api.get.mockClear();
    component.openItemDlg({
      itemType: 'BASIC',
      basicsvc: { pk: 'b-1', name: '洗澡' },
      svcName: '洗澡',
      price: 800,
      qty: 1,
    });
    expect(api.get).not.toHaveBeenCalledWith('svcorder/suggestprice', expect.anything());
    expect(component.dialogForm.controls.price.value).toBe(800);
  });

  it('D-2：明細 Dialog 選定計價加價服務時於數量旁顯示單位；固定價不顯示', async () => {
    await setup('OPEN', 'm');
    const base = api.get.getMockImplementation();
    api.get.mockImplementation((url: string, options?: unknown) => {
      if (url !== 'svcorder/suggestprice') return base?.(url, options);
      const { svcUid } = (options as { params: { svcUid: string } }).params;
      return of(
        svcUid === 'e-timed' ? { price: 100, unit: 'MINUTE', unitQty: 10 } : { price: 500, unit: null, unitQty: null },
      );
    });
    component.dialogForm.controls.itemType.setValue('EXTRA');

    component.dialogForm.controls.extrasvc.setValue({ pk: 'e-timed', name: '拆結' });
    expect(component.dialogUnitLabel()).toBe('每 10 分鐘');

    component.dialogForm.controls.extrasvc.setValue({ pk: 'e-fixed', name: '除蚤' });
    expect(component.dialogUnitLabel()).toBe('');
  });

  it('D-2：開啟既有加價服務列後，類型事件重發同值不清空服務、名稱、單價與單位', async () => {
    await setup('OPEN', 'm');
    component.openItemDlg({
      itemType: 'EXTRA',
      extrasvc: { pk: 'e-timed', name: '拆結' },
      extrasvcUid: 'e-timed',
      svcName: '拆結',
      price: 100,
      qty: 3,
      unit: 'MINUTE',
      unitQty: 10,
    });

    component.dialogForm.controls.itemType.setValue('EXTRA');

    const dialog = component.dialogForm.getRawValue();
    expect(dialog.extrasvc).toEqual({ pk: 'e-timed', name: '拆結' });
    expect(dialog.svcName).toBe('拆結');
    expect(dialog.price).toBe(100);
    expect(dialog.unit).toBe('MINUTE');
    expect(dialog.unitQty).toBe(10);
    expect(component.dialogUnitLabel()).toBe('每 10 分鐘');
  });

  it('C-4：開啟既有加價服務列後，同一服務重發不重新查建議價，單價維持原值', async () => {
    await setup('OPEN', 'm');
    component.openItemDlg({
      itemType: 'EXTRA',
      extrasvc: { pk: 'e-timed', name: '拆結' },
      extrasvcUid: 'e-timed',
      svcName: '拆結',
      price: 120,
      qty: 3,
    });
    api.get.mockClear();

    component.dialogForm.controls.extrasvc.setValue({ pk: 'e-timed', name: '拆結' });

    expect(api.get).not.toHaveBeenCalledWith('svcorder/suggestprice', expect.anything());
    expect(component.dialogForm.controls.price.value).toBe(120);
  });

  it('C-4：開啟既有基本服務列後，同一服務重發不重新查建議價，單價維持原值', async () => {
    await setup('OPEN', 'm');
    component.openItemDlg({
      itemType: 'BASIC',
      basicsvc: { pk: 'b-1', name: '洗澡' },
      basicsvcUid: 'b-1',
      svcName: '洗澡',
      price: 900,
      qty: 1,
    });
    api.get.mockClear();

    component.dialogForm.controls.basicsvc.setValue({ pk: 'b-1', name: '洗澡' });

    expect(api.get).not.toHaveBeenCalledWith('svcorder/suggestprice', expect.anything());
    expect(component.dialogForm.controls.price.value).toBe(900);
  });

  it('C-8：即時計算明細合計與應收總額；折扣不得大於明細合計', async () => {
    await setup('OPEN', 'm');

    component.form.controls.discount.setValue(100);
    expect(component.amounts()).toEqual(expect.objectContaining({ itemTotal: 800, totalAmount: 700 }));

    component.form.controls.discount.setValue(900);
    expect(component.form.controls.discount.errors).toEqual({ server: '折扣不得大於明細合計' });
  });

  it('造型：依毛孩物種列出部位，載入已選選項；勾選後回寫 styles 並沿用既有列 pk', async () => {
    await setup('OPEN', 'm');

    expect(component.styleSections().map((s) => s.key)).toEqual(['len', 'sp']);
    expect(component.styleForm.getRawValue()).toEqual({ len: '3mm', sp: [] });

    component.styleForm.controls['sp'].setValue(['bow']);
    expect(component.form.controls.styles.value).toEqual([{ pk: 's-1', styleItemUid: '3mm' }, { styleItemUid: 'bow' }]);
  });

  it('結帳：開啟結帳視窗並傳入 pk、ver、應收總額；結帳成功以回傳訂單更新畫面', async () => {
    await setup('OPEN');
    dialogResult = stored('COMPLETED', { payMethod: 'CASH' });

    component.checkout();

    expect(dialog.open.mock.calls.at(-1)?.[1]?.data).toEqual({ pk: 'o-1', ver: 2, totalAmount: 800 });
    expect(component.statusLabel()).toBe('已結帳');
    expect(component.payMethodLabel()).toBe('現金');
  });

  it('通知取件：確認後呼叫 notify 並更新通知時間', async () => {
    await setup('OPEN');
    api.post.mockReturnValue(of(stored('OPEN', { notifyTime: '2026-10-16T16:00:00', ver: 3 })));

    component.notify();

    expect(api.post).toHaveBeenCalledWith('svcorder/notify', { pk: 'o-1', ver: 2 });
    expect(component.statusLabel()).toBe('待取件');
  });

  it('造型：停用部位已選的選項顯示為唯讀，勾選其他部位時不會被拿掉', async () => {
    await setup('OPEN', 'm', {
      styles: [
        { pk: 's-1', styleItemUid: '3mm' },
        { pk: 's-9', styleItemUid: 'retro' },
      ],
    });

    expect(component.styleSections().map((s) => s.key)).toEqual(['len', 'sp', 'old']);
    expect(component.styleForm.controls['old'].disabled).toBe(true);

    component.styleForm.controls['sp'].setValue(['bow']);

    expect(component.form.controls.styles.value).toEqual([
      { pk: 's-1', styleItemUid: '3mm' },
      { styleItemUid: 'bow' },
      { pk: 's-9', styleItemUid: 'retro' },
    ]);
  });

  it('C-3：快速連續換毛孩時，只套用最後一隻的預設值', async () => {
    await setup('OPEN', 'm');
    const pending: Record<string, Subject<unknown>> = { 'pet-2': new Subject(), 'pet-3': new Subject() };
    api.get.mockImplementation((url: string, opts?: { params?: { petUid?: string } }) =>
      url === 'svcorder/create' ? pending[opts?.params?.petUid ?? ''] : of(stored()),
    );

    component.form.controls.pet.setValue({ pk: 'pet-2', name: '咪咪', speciesUid: 'dog' });
    component.form.controls.pet.setValue({ pk: 'pet-3', name: '小黑', speciesUid: 'dog' });
    pending['pet-3'].next({
      pet: { pk: 'pet-3', name: '小黑', speciesUid: 'dog' },
      member: { name: '陳美美' },
      memberUid: 'm-3',
      isNew: 'Y',
      styles: [],
    });
    pending['pet-2'].next({
      pet: { pk: 'pet-2', name: '咪咪', speciesUid: 'dog' },
      member: { name: '李大華' },
      memberUid: 'm-2',
      isNew: 'N',
      styles: [],
    });

    expect(component.memberName()).toBe('陳美美');
    expect(component.form.controls.memberUid.value).toBe('m-3');
  });
});
