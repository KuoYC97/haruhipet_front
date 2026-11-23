import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { provideNativeDateAdapter } from '@angular/material/core';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { TranslateModule } from '@ngx-translate/core';
import { of } from 'rxjs';
import { ApolloTestingController, ApolloTestingModule } from 'apollo-angular/testing';

import { PetEditComponent } from './petedit.component';
import { ApiService } from '../../../core/services/api/api.service';
import { TabService } from '../../../core/services/tab/tab.service';
import { PetEntity } from '../../../models/pet.model';
import { SpeciesEntity } from '../../../models/species.model';
import { SvcorderRow } from '../../../models/svcorder.model';
import { SpeciesOptionsService } from '../../../core/services/species/species-options.service';

const DOG: SpeciesEntity = {
  pk: 'sp_dog',
  speciesId: 'dog',
  name: '狗',
  status: 'ACTIVE',
  sizes: [
    { pk: 'sz_s', name: '小型', weightMin: 0, status: 'ACTIVE' },
    { pk: 'sz_m', name: '中型', weightMin: 10, status: 'ACTIVE' },
  ],
  varieties: [
    { pk: 'v_poodle', name: '貴賓', coattypeUid: 'c_curly', status: 'ACTIVE' },
    { pk: 'v_mix', name: '米克斯', coattypeUid: null, status: 'ACTIVE' },
    { pk: 'v_old', name: '舊品種', coattypeUid: 'c_old', status: 'INACTIVE' },
    { pk: 'v_oldcoat', name: '停用毛質品種', coattypeUid: 'c_off', status: 'ACTIVE' },
  ],
  coats: [
    { pk: 'c_curly', name: '捲毛', status: 'ACTIVE' },
    { pk: 'c_short', name: '短毛', status: 'ACTIVE' },
    { pk: 'c_off', name: '舊毛質', status: 'INACTIVE' },
  ],
};
const CAT_INACTIVE: SpeciesEntity = {
  pk: 'sp_cat',
  speciesId: 'cat',
  name: '貓',
  status: 'INACTIVE',
  sizes: [{ pk: 'sz_cat', name: '貓體型', weightMin: 0, status: 'ACTIVE' }],
  varieties: [
    { pk: 'v_a', name: '品種A', status: 'ACTIVE' },
    { pk: 'v_b', name: '品種B', status: 'ACTIVE' },
  ],
  coats: [
    { pk: 'c_a', name: '毛質A', status: 'ACTIVE' },
    { pk: 'c_b', name: '毛質B', status: 'ACTIVE' },
  ],
};

const CREATE_RESULT = {
  pk: null,
  petId: null,
  name: null,
  member: null,
  speciesUid: null,
  sex: 'M',
  isWafer: 'N',
  isAlone: 'N',
  isNeutered: 'N',
  kilogram: null,
  birthday: null,
  status: 'ACTIVE',
  ver: null,
} as unknown as PetEntity;

function petRow(overrides: Partial<PetEntity> = {}): PetEntity {
  return {
    pk: 'pk_pet',
    petId: 'P001',
    name: '小白',
    member: { pk: 'm1', name: '王小明', mobilePhone: '0912345678', status: 'ACTIVE' },
    speciesUid: 'sp_dog',
    varietyUid: 'v_poodle',
    coattypeUid: 'c_short',
    sizeUid: 'sz_m',
    birthday: null,
    kilogram: 12,
    sex: 'M',
    isWafer: 'Y',
    microchipNo: '123456789012345',
    isAlone: 'N',
    isNeutered: 'N',
    rmk: null,
    status: 'ACTIVE',
    ver: 1,
    ...overrides,
  };
}

describe('PetEditComponent', () => {
  async function setup(options: { mode: 'a' | 'm' | 'b'; pet?: PetEntity; species?: SpeciesEntity[] }) {
    const mockApiService = {
      get: jest.fn((url: string) => {
        if (url === 'pet/create') return of(CREATE_RESULT);
        return of(options.pet ?? petRow());
      }),
      post: jest.fn().mockReturnValue(of({})),
      postText: jest.fn().mockReturnValue(of('')),
    };
    const mockTabService = {
      openedTabs: jest.fn().mockReturnValue([]),
      addTab: jest.fn(),
      updateTab: jest.fn(),
      closeTab: jest.fn(),
      openEditTab: jest.fn(),
    };
    const mockDialog = { open: jest.fn().mockReturnValue({ afterClosed: () => of(false) }) };

    await TestBed.configureTestingModule({
      imports: [PetEditComponent, TranslateModule.forRoot(), NoopAnimationsModule, ApolloTestingModule],
      providers: [
        provideNativeDateAdapter(),
        { provide: ApiService, useValue: mockApiService },
        { provide: SpeciesOptionsService, useValue: { all: () => of(options.species ?? [DOG, CAT_INACTIVE]) } },
        { provide: TabService, useValue: mockTabService },
        { provide: MatDialog, useValue: mockDialog },
        {
          provide: Router,
          useValue: {
            url: `/pet/${options.mode === 'a' ? 'add' : 'pk_pet'}?mode=${options.mode}`,
            navigate: jest.fn(),
            config: [],
          },
        },
        {
          provide: ActivatedRoute,
          useValue: {
            params: of({ pk: options.mode === 'a' ? 'add' : 'pk_pet' }),
            queryParams: of({ mode: options.mode }),
          },
        },
      ],
    }).compileComponents();

    const fixture: ComponentFixture<PetEditComponent> = TestBed.createComponent(PetEditComponent);
    fixture.detectChanges();
    return { fixture, component: fixture.componentInstance, mockApiService, mockTabService };
  }

  describe('載入與模式', () => {
    it('新增模式：呼叫 pet/create 帶入預設值，表單可編輯', async () => {
      const { component, mockApiService } = await setup({ mode: 'a' });

      expect(mockApiService.get).toHaveBeenCalledWith('pet/create');
      expect(component.form.enabled).toBe(true);
      expect(component.form.controls.sex.value).toBe('M');
      expect(component.form.controls.isWafer.value).toBe('N');
    });

    it('修改模式：載入毛孩資料，表單可編輯', async () => {
      const { component, mockApiService } = await setup({ mode: 'm' });

      expect(mockApiService.get).toHaveBeenCalledWith('pet/pk_pet');
      expect(component.form.enabled).toBe(true);
      expect(component.form.controls.name.value).toBe('小白');
    });

    it('檢視模式：表單 disabled', async () => {
      const { component } = await setup({ mode: 'b' });

      expect(component.form.disabled).toBe(true);
    });

    it('載入時不觸發連動：已存的品種、毛質、體型、晶片號碼維持原值', async () => {
      const { component } = await setup({ mode: 'm' });

      expect(component.form.getRawValue()).toMatchObject({
        varietyUid: 'v_poodle',
        coattypeUid: 'c_short',
        sizeUid: 'sz_m',
        microchipNo: '123456789012345',
      });
    });
  });

  describe('物種／品種／毛質選項', () => {
    it('speciesOptions 含啟用物種，並保留目前已選的停用物種', async () => {
      const { component } = await setup({ mode: 'a' });
      expect(component.speciesOptions().map((o) => o.value)).toEqual(['sp_dog']);

      component.form.controls.speciesUid.setValue('sp_cat');
      expect(component.speciesOptions().map((o) => o.value)).toEqual(['sp_dog', 'sp_cat']);
    });

    it('speciesName 為所選物種名稱', async () => {
      const { component } = await setup({ mode: 'm' });

      expect(component.speciesName()).toBe('狗');
    });

    it('物種啟用：品種與毛質選項為該物種啟用項目，加上目前已選的停用項', async () => {
      const { component } = await setup({ mode: 'm', pet: petRow({ varietyUid: 'v_old', coattypeUid: 'c_off' }) });

      expect(component.varietyOptions().map((o) => o.value)).toEqual(['v_poodle', 'v_mix', 'v_old', 'v_oldcoat']);
      expect(component.coatOptions().map((o) => o.value)).toEqual(['c_curly', 'c_short', 'c_off']);
    });

    it('物種已停用：品種與毛質只保留目前已選的那一項（species.md C-3）', async () => {
      const { component } = await setup({
        mode: 'm',
        species: [CAT_INACTIVE],
        pet: petRow({ speciesUid: 'sp_cat', varietyUid: 'v_a', coattypeUid: 'c_b', kilogram: null, sizeUid: null }),
      });

      expect(component.varietyOptions().map((o) => o.value)).toEqual(['v_a']);
      expect(component.coatOptions().map((o) => o.value)).toEqual(['c_b']);
    });

    it('未選物種時品種與毛質選項為空', async () => {
      const { component } = await setup({ mode: 'a' });

      expect(component.varietyOptions()).toEqual([]);
      expect(component.coatOptions()).toEqual([]);
    });
  });

  describe('欄位連動', () => {
    it('新增模式變更物種：清空品種與毛質', async () => {
      const { component } = await setup({ mode: 'a' });
      component.form.controls.speciesUid.setValue('sp_dog');
      component.form.patchValue({ varietyUid: 'v_mix', coattypeUid: 'c_short' });

      component.form.controls.speciesUid.setValue('sp_cat');

      expect(component.form.controls.varietyUid.value).toBeNull();
      expect(component.form.controls.coattypeUid.value).toBeNull();
    });

    it('選品種：帶出建議毛質', async () => {
      const { component } = await setup({ mode: 'a' });
      component.form.controls.speciesUid.setValue('sp_dog');

      component.form.controls.varietyUid.setValue('v_poodle');

      expect(component.form.controls.coattypeUid.value).toBe('c_curly');
    });

    it('選品種：沒有建議毛質時不動現有毛質', async () => {
      const { component } = await setup({ mode: 'a' });
      component.form.controls.speciesUid.setValue('sp_dog');
      component.form.controls.coattypeUid.setValue('c_short');

      component.form.controls.varietyUid.setValue('v_mix');

      expect(component.form.controls.coattypeUid.value).toBe('c_short');
    });

    it('選品種：建議毛質已停用時不動現有毛質', async () => {
      const { component } = await setup({ mode: 'a' });
      component.form.controls.speciesUid.setValue('sp_dog');
      component.form.controls.coattypeUid.setValue('c_short');

      component.form.controls.varietyUid.setValue('v_oldcoat');

      expect(component.form.controls.coattypeUid.value).toBe('c_short');
    });

    it('體重變更：依體型門檻判定 sizeUid，並顯示體型名稱', async () => {
      const { component } = await setup({ mode: 'a' });
      component.form.controls.speciesUid.setValue('sp_dog');

      component.form.controls.kilogram.setValue(12);

      expect(component.form.controls.sizeUid.value).toBe('sz_m');
      expect(component.showSize()).toBe(true);
      expect(component.sizeName()).toBe('中型');
    });

    it('體重清空：體型清空且隱藏體型欄位', async () => {
      const { component } = await setup({ mode: 'a' });
      component.form.controls.speciesUid.setValue('sp_dog');
      component.form.controls.kilogram.setValue(12);

      component.form.controls.kilogram.setValue(null);

      expect(component.form.controls.sizeUid.value).toBeNull();
      expect(component.showSize()).toBe(false);
    });

    it('物種已停用：不判定體型，體型欄位隱藏', async () => {
      const { component } = await setup({ mode: 'a' });
      component.form.controls.speciesUid.setValue('sp_cat');

      component.form.controls.kilogram.setValue(5);

      expect(component.form.controls.sizeUid.value).toBeNull();
      expect(component.showSize()).toBe(false);
    });

    it('變更物種後依現有體重重判體型', async () => {
      const { component } = await setup({
        mode: 'a',
        species: [
          DOG,
          { ...DOG, pk: 'sp_big', sizes: [{ pk: 'sz_big', name: '大型', weightMin: 0, status: 'ACTIVE' }] },
        ],
      });
      component.form.controls.speciesUid.setValue('sp_dog');
      component.form.controls.kilogram.setValue(12);
      expect(component.form.controls.sizeUid.value).toBe('sz_m');

      component.form.controls.speciesUid.setValue('sp_big');

      expect(component.form.controls.sizeUid.value).toBe('sz_big');
    });

    it('是否植入晶片為是時才顯示晶片號碼；改為否時清空晶片號碼', async () => {
      const { component } = await setup({ mode: 'a' });
      expect(component.showMicrochipno()).toBe(false);

      component.form.controls.isWafer.setValue('Y');
      component.form.controls.microchipNo.setValue('123');
      expect(component.showMicrochipno()).toBe(true);

      component.form.controls.isWafer.setValue('N');
      expect(component.showMicrochipno()).toBe(false);
      expect(component.form.controls.microchipNo.value).toBeNull();
    });
  });

  describe('ageText', () => {
    afterEach(() => {
      jest.useRealTimers();
    });

    it('沒有生日時為空字串', async () => {
      const { component } = await setup({ mode: 'a' });

      expect(component.ageText()).toBe('');
    });

    it('依生日算出歲數與月數；不滿一歲只顯示月數', async () => {
      jest.useFakeTimers({
        now: new Date(2026, 5, 15),
        doNotFake: ['setTimeout', 'setInterval', 'queueMicrotask', 'nextTick'],
      });
      const { component } = await setup({ mode: 'a' });

      component.form.controls.birthday.setValue('2024-03-10');
      expect(component.ageText()).toBe('約2歲3個月大');

      component.form.controls.birthday.setValue('2026-03-10');
      expect(component.ageText()).toBe('約3個月大');
    });
  });

  describe('模板與表單接線', () => {
    it('關鍵欄位的 formControlName 都存在（新增模式、物種為下拉）', async () => {
      const { fixture } = await setup({ mode: 'a' });
      const names = Array.from(fixture.nativeElement.querySelectorAll('[formControlName]')).map((el) =>
        (el as HTMLElement).getAttribute('formControlName'),
      );

      expect(names).toEqual(
        expect.arrayContaining([
          'name',
          'sex',
          'petId',
          'member',
          'birthday',
          'speciesUid',
          'varietyUid',
          'kilogram',
          'isWafer',
          'isAlone',
          'isNeutered',
          'coattypeUid',
          'rmk',
        ]),
      );
    });

    it('非新增模式物種以唯讀文字顯示，不渲染物種下拉', async () => {
      const { fixture } = await setup({ mode: 'm' });
      const names = Array.from(fixture.nativeElement.querySelectorAll('[formControlName]')).map((el) =>
        (el as HTMLElement).getAttribute('formControlName'),
      );

      expect(names).not.toContain('speciesUid');
    });

    it('晶片號碼欄位只在植入晶片為是時渲染', async () => {
      const { fixture, component } = await setup({ mode: 'a' });
      const has = () => !!fixture.nativeElement.querySelector('[formControlName="microchipNo"]');
      expect(has()).toBe(false);

      component.form.controls.isWafer.setValue('Y');
      fixture.detectChanges();

      expect(has()).toBe(true);
    });

    it('必填欄位未填時表單 invalid，補齊後 valid', async () => {
      const { component } = await setup({ mode: 'a' });
      expect(component.form.valid).toBe(false);
      const required = ['name', 'member', 'speciesUid'] as const;
      required.forEach((k) => expect(component.form.controls[k].hasError('required')).toBe(true));

      component.form.patchValue({
        name: '小白',
        member: petRow().member,
        speciesUid: 'sp_dog',
      });

      expect(component.form.valid).toBe(true);
    });
  });

  describe('美容紀錄頁籤', () => {
    it('依毛孩 pk 篩選並排除已取消', async () => {
      const { component } = await setup({ mode: 'b' });
      const apollo = TestBed.inject(ApolloTestingController);

      component.orderFetcher()!({ page: 0, size: 100, sort: null }).subscribe();

      expect(apollo.expectOne(component['orderListConfig'].query).operation.variables).toMatchObject({
        filters: [
          { field: 'petUid', op: 'EQ', value: 'pk_pet' },
          { field: 'status', op: 'NE', value: 'CANCELLED' },
        ],
      });
    });

    it('新增模式沒有紀錄可查', async () => {
      const { component } = await setup({ mode: 'a' });

      expect(component.orderFetcher()).toBeUndefined();
    });

    it('來源預約為空時顯示「現場」', async () => {
      const { component } = await setup({ mode: 'b' });
      const col = component.orderColDefs.find((c) => c.field === 'appointment.appointmentId')!;
      const format = col.valueFormatter as (p: { value: string | undefined }) => string;

      expect(format({ value: undefined })).toBe('現場');
      expect(format({ value: 'A001' })).toBe('A001');
    });

    it('雙擊開啟訂單編輯頁', async () => {
      const { component, mockTabService } = await setup({ mode: 'b' });

      component.openOrder({ pk: 'o1', svcorderId: 'S001' } as SvcorderRow);

      expect(mockTabService.openEditTab).toHaveBeenCalledWith('/svcorder/o1', '訂單查詢(S001)');
    });
  });
});
