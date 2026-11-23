import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BasicsvcEditComponent } from './basicsvcedit.component';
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
import { BasicsvcEntity } from '../../../models/basicsvc.model';
import { SpeciesOptionsService } from '../../../core/services/species/species-options.service';

const speciesList: SpeciesEntity[] = [
  {
    pk: 'sp-d',
    speciesId: 'D',
    name: '狗',
    status: 'ACTIVE',
    coats: [
      { pk: 'coat-short', name: '短毛', status: 'ACTIVE' },
      { pk: 'coat-old', name: '舊毛質', status: 'INACTIVE' },
    ],
  },
  {
    pk: 'sp-c',
    speciesId: 'C',
    name: '貓',
    status: 'ACTIVE',
    coats: [{ pk: 'coat-cat', name: '單層短毛', status: 'ACTIVE' }],
  },
];

const stored: BasicsvcEntity = {
  pk: 'test-pk',
  basicsvcId: 'B00001',
  name: '洗澡',
  speciesUid: 'sp-d',
  status: 'ACTIVE',
  prices: [{ pk: 'p1', coattypeUid: 'coat-short', weightMin: 0, weightMax: 3, price: 450 }],
  ver: 0,
};

describe('BasicsvcEditComponent', () => {
  let component: BasicsvcEditComponent;
  let fixture: ComponentFixture<BasicsvcEditComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BasicsvcEditComponent, MatDialogModule, NoopAnimationsModule, TranslateModule.forRoot()],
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
            url: '/basicsvc/test-pk',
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

    fixture = TestBed.createComponent(BasicsvcEditComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('應該成功建立', () => {
    expect(component).toBeTruthy();
  });

  it('應該包含預期的表單欄位與必填限制', () => {
    ['basicsvcId', 'name', 'speciesUid', 'status', 'prices'].forEach((key) =>
      expect(component.form.contains(key)).toBe(true),
    );

    component.form.controls.name.setValue(null);
    expect(component.form.controls.name.valid).toBe(false);
    component.form.controls.name.setValue('洗澡');
    expect(component.form.controls.name.valid).toBe(true);
  });

  it('載入資料時帶出定價列，種類以名稱顯示', () => {
    expect(component.prices.length).toBe(1);
    expect(component.speciesName()).toBe('狗');
  });

  it('毛質選項只列所選種類的啟用毛質，另加該列目前已選的停用毛質', () => {
    expect(component.coatOptions().map((o) => o.value)).toEqual(['coat-short']);

    component.priceForm.patchValue({ coattypeUid: 'coat-old' });
    expect(component.coatOptions().map((o) => o.value)).toEqual(['coat-short', 'coat-old']);
  });

  it('體重下限大於上限時定價表單無效', () => {
    component.priceForm.patchValue({
      coattypeUid: 'coat-short',
      weightMin: 5,
      weightMax: 3,
      price: 450,
    });
    expect(component.priceForm.hasError('weightRange')).toBe(true);

    component.priceForm.patchValue({ weightMax: 5 });
    expect(component.priceForm.valid).toBe(true);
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
