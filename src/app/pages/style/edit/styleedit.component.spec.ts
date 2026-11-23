import { ComponentFixture, TestBed } from '@angular/core/testing';
import { StyleEditComponent } from './styleedit.component';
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
import { StyleEntity } from '../../../models/style.model';
import { SpeciesOptionsService } from '../../../core/services/species/species-options.service';

const speciesList: SpeciesEntity[] = [
  { pk: 'sp-d', speciesId: 'D', name: '狗', status: 'ACTIVE' },
  { pk: 'sp-c', speciesId: 'C', name: '貓', status: 'ACTIVE' },
  { pk: 'sp-x', speciesId: 'X', name: '舊種類', status: 'INACTIVE' },
];

const stored: StyleEntity = {
  pk: 'test-pk',
  speciesUid: 'sp-d',
  name: '長度',
  isMulti: 'N',
  seq: 1,
  status: 'ACTIVE',
  items: [
    { pk: 'i1', name: '5mm', seq: 1, status: 'ACTIVE' },
    { pk: 'i2', name: '3mm', seq: 2, status: 'INACTIVE' },
  ],
  ver: 0,
};

describe('StyleEditComponent', () => {
  let component: StyleEditComponent;
  let fixture: ComponentFixture<StyleEditComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StyleEditComponent, MatDialogModule, NoopAnimationsModule, TranslateModule.forRoot()],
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
            url: '/style/test-pk',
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

    fixture = TestBed.createComponent(StyleEditComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('應該成功建立', () => {
    expect(component).toBeTruthy();
  });

  it('應該包含預期的表單欄位與必填限制', () => {
    ['speciesUid', 'name', 'isMulti', 'seq', 'status', 'items', 'ver'].forEach((key) =>
      expect(component.form.contains(key)).toBe(true),
    );

    component.form.controls.name.setValue(null);
    expect(component.form.controls.name.valid).toBe(false);
    component.form.controls.name.setValue('長度');
    expect(component.form.controls.name.valid).toBe(true);
  });

  it('載入資料時帶出選項列，種類以名稱顯示', () => {
    expect(component.items.length).toBe(2);
    expect(component.speciesName()).toBe('狗');
  });

  it('種類下拉只列啟用種類', () => {
    expect(component.speciesOptions().map((o) => o.value)).toEqual(['sp-d', 'sp-c']);
  });

  it('新增選項時預設排序 0、狀態啟用', () => {
    component.itemForm.patchValue({ name: '舊值', seq: 5, status: 'INACTIVE' });
    component.itemForm.reset();

    expect(component.itemForm.getRawValue()).toEqual({ pk: null, name: null, seq: 0, status: 'ACTIVE' });
  });
});
