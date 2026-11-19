import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HomevisitEditComponent } from './homevisitedit.component';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';
import { ApiService } from '../../../core/services/api/api.service';
import { TabService } from '../../../core/services/tab/tab.service';
import { MatDialogModule } from '@angular/material/dialog';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { TranslateModule } from '@ngx-translate/core';
import { HomevisitEntity } from '../../../models/homevisit.model';

const stored: HomevisitEntity = {
  pk: 'test-pk',
  kmMin: 1.1,
  kmMax: 2,
  fee: 80,
  status: 'ACTIVE',
  ver: 0,
};

describe('HomevisitEditComponent', () => {
  let component: HomevisitEditComponent;
  let fixture: ComponentFixture<HomevisitEditComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomevisitEditComponent, MatDialogModule, NoopAnimationsModule, TranslateModule.forRoot()],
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
            url: '/homevisit/test-pk',
            navigate: jest.fn(),
          },
        },
        {
          provide: ApiService,
          useValue: {
            get: jest.fn().mockReturnValue(of(stored)),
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

    fixture = TestBed.createComponent(HomevisitEditComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('應該成功建立', () => {
    expect(component).toBeTruthy();
  });

  it('載入資料後帶出欄位，狀態為啟用', () => {
    expect(component.form.getRawValue()).toMatchObject({ kmMin: 1.1, kmMax: 2, fee: 80, status: 'ACTIVE' });
    expect(component.isActive()).toBe(true);
  });

  it('距離下限大於上限時表單無效', () => {
    component.form.patchValue({ kmMin: 3, kmMax: 2 });
    expect(component.form.hasError('kmRange')).toBe(true);

    component.form.patchValue({ kmMax: 3 });
    expect(component.form.valid).toBe(true);
  });

  it('距離超出 0～9999.9 時無效', () => {
    component.form.controls.kmMin.setValue(-0.1);
    expect(component.form.controls.kmMin.valid).toBe(false);
    component.form.controls.kmMax.setValue(10000);
    expect(component.form.controls.kmMax.valid).toBe(false);
  });

  it('單趟費用須大於 0', () => {
    component.form.controls.fee.setValue(0);
    expect(component.form.controls.fee.valid).toBe(false);
    component.form.controls.fee.setValue(0.01);
    expect(component.form.controls.fee.valid).toBe(true);
  });
});
