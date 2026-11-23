import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ExtrasvcEditComponent } from './extrasvcedit.component';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';
import { ApiService } from '../../../core/services/api/api.service';
import { TabService } from '../../../core/services/tab/tab.service';
import { MatDialogModule } from '@angular/material/dialog';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { TranslateModule } from '@ngx-translate/core';
import { SpeciesEntity } from '../../../models/species.model';
import { ExtrasvcEntity } from '../../../models/extrasvc.model';
import { SpeciesOptionsService } from '../../../core/services/species/species-options.service';

const speciesList: SpeciesEntity[] = [
  {
    pk: 'sp-d',
    speciesId: 'D',
    name: '狗',
    status: 'ACTIVE',
    sizes: [
      { pk: 'size-s', name: '小', weightMin: 0, status: 'ACTIVE' },
      { pk: 'size-old', name: '舊體型', weightMin: 99, status: 'INACTIVE' },
    ],
    coats: [{ pk: 'coat-short', name: '短毛', status: 'ACTIVE' }],
  },
  {
    pk: 'sp-c',
    speciesId: 'C',
    name: '貓',
    status: 'ACTIVE',
    sizes: [],
    coats: [{ pk: 'coat-cat', name: '單層短毛', status: 'ACTIVE' }],
  },
];

const stored: ExtrasvcEntity = {
  pk: 'test-pk',
  extrasvcId: 'E00001',
  name: '逾時費',
  speciesUid: 'sp-d',
  status: 'ACTIVE',
  prices: [{ pk: 'p1', sizeUid: 'size-s', coattypeUid: null, unit: 'HOUR', unitQty: 1, price: 50 }],
  ver: 0,
};

describe('ExtrasvcEditComponent', () => {
  let component: ExtrasvcEditComponent;
  let fixture: ComponentFixture<ExtrasvcEditComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ExtrasvcEditComponent, MatDialogModule, NoopAnimationsModule, TranslateModule.forRoot()],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: {
            params: of({ pk: 'test-pk' }),
            queryParams: of({ mode: 'm' }),
          },
        },
        {
          provide: Router,
          useValue: {
            url: '/extrasvc/test-pk',
            navigate: jest.fn(),
          },
        },
        { provide: SpeciesOptionsService, useValue: { all: () => of(speciesList) } },
        {
          provide: ApiService,
          useValue: {
            get: jest.fn(() => of(stored)),
            post: jest.fn().mockReturnValue(of({})),
            postText: jest.fn().mockReturnValue(of('')),
          },
        },
        {
          provide: TabService,
          useValue: {
            openedTabs: jest.fn().mockReturnValue([]),
            addTab: jest.fn(),
            updateTab: jest.fn(),
            closeTab: jest.fn(),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ExtrasvcEditComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('應該成功建立', () => {
    expect(component).toBeTruthy();
  });

  it('應該包含預期的表單欄位與必填限制', () => {
    ['extrasvcId', 'name', 'speciesUid', 'status', 'prices'].forEach((key) =>
      expect(component.form.contains(key)).toBe(true),
    );

    component.form.controls.name.setValue(null);
    expect(component.form.controls.name.valid).toBe(false);
    component.form.controls.name.setValue('手剪');
    expect(component.form.controls.name.valid).toBe(true);
  });

  it('載入資料時帶出定價列，種類以名稱顯示', () => {
    expect(component.prices.length).toBe(1);
    expect(component.speciesName()).toBe('狗');
  });

  it('體型選項只列啟用體型，另加該列目前已選的停用體型', () => {
    expect(component.sizeOptions().map((o) => o.value)).toEqual(['size-s']);

    component.priceForm.patchValue({ sizeUid: 'size-old' });
    expect(component.sizeOptions().map((o) => o.value)).toEqual(['size-s', 'size-old']);
  });

  it('種類沒有體型時隱藏體型欄', () => {
    expect(component.showSize()).toBe(true);

    component.form.controls.speciesUid.setValue('sp-c');
    expect(component.showSize()).toBe(false);
    expect(component.coatOptions().map((o) => o.value)).toEqual(['coat-cat']);
  });

  it('選了計價單位時單位量必填，清空計價單位時一併清空單位量', () => {
    component.priceForm.patchValue({ unit: 'MINUTE', unitQty: null, price: 100 });
    expect(component.priceForm.hasError('unitQty')).toBe(true);

    component.priceForm.patchValue({ unitQty: 10 });
    expect(component.priceForm.valid).toBe(true);

    component.priceForm.patchValue({ unit: null });
    expect(component.priceForm.controls.unitQty.value).toBeNull();
  });

  it('尚未選種類時不開定價 Dialog，改提示先選種類', () => {
    const confirm = jest.spyOn(component, 'showConfirm').mockReturnValue({} as never);
    component.form.controls.speciesUid.setValue(null);

    let result: unknown = 'not-called';
    component.openPriceDlg().subscribe((r) => (result = r));

    expect(confirm).toHaveBeenCalledWith('請先選擇適用種類', false);
    expect(result).toBeNull();
  });
});
