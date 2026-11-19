import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { TranslateModule } from '@ngx-translate/core';
import { provideNativeDateAdapter } from '@angular/material/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { ApolloTestingController, ApolloTestingModule } from 'apollo-angular/testing';

import { MemberEditComponent } from './memberedit.component';
import { ApiService } from '../../../core/services/api/api.service';
import { TabService } from '../../../core/services/tab/tab.service';
import { MemberEntity, MemberStatus } from '../../../models/member.model';
import { PETS_QUERY } from '../../../models/pet.graphql';
import { SVCORDERS_QUERY, SvcorderRow } from '../../../models/svcorder.graphql';

function memberRow(status: MemberStatus, ver = 3): MemberEntity {
  return { pk: '123', name: '王小明', mobilePhone: '0912345678', status, ver, emrs: [] };
}

describe('MemberEditComponent', () => {
  async function setup(
    options: {
      initialStatus?: MemberStatus;
      confirm?: Observable<boolean>;
      post?: Observable<MemberEntity>;
    } = {},
  ) {
    const mockApiService = {
      get: jest.fn().mockReturnValue(of(memberRow(options.initialStatus ?? 'ACTIVE'))),
      post: jest.fn().mockReturnValue(options.post ?? of(memberRow('INACTIVE', 4))),
      postText: jest.fn().mockReturnValue(of('')),
    };
    const mockDialog = { open: jest.fn().mockReturnValue({ afterClosed: () => options.confirm ?? of(false) }) };

    await TestBed.configureTestingModule({
      imports: [MemberEditComponent, TranslateModule.forRoot(), NoopAnimationsModule, ApolloTestingModule],
      providers: [
        provideNativeDateAdapter(),
        { provide: ApiService, useValue: mockApiService },
        {
          provide: TabService,
          useValue: {
            openedTabs: jest.fn().mockReturnValue([]),
            addTab: jest.fn(),
            updateTab: jest.fn(),
            closeTab: jest.fn(),
            openEditTab: jest.fn(),
          },
        },
        { provide: Router, useValue: { url: '/member/123?mode=b', navigate: jest.fn() } },
        {
          provide: ActivatedRoute,
          useValue: { params: of({ pk: '123' }), queryParams: of({ mode: 'b' }) },
        },
      ],
    })
      // 元件自己 import 了 MatDialogModule，單靠 providers 會被元件層的真實 MatDialog 蓋過
      .overrideProvider(MatDialog, { useValue: mockDialog })
      .compileComponents();

    const fixture = TestBed.createComponent(MemberEditComponent);
    fixture.detectChanges();

    return { component: fixture.componentInstance, mockApiService, mockDialog };
  }

  it('should create', async () => {
    const { component } = await setup();
    expect(component).toBeTruthy();
  });

  it('瀏覽模式載入含緊急聯絡人的會員後，整個表單（含子表列）維持鎖住', async () => {
    const { component, mockApiService } = await setup();
    mockApiService.get.mockReturnValue(
      of({ ...memberRow('ACTIVE'), emrs: [{ pk: 'e1', name: '陳大明', mobilePhone: '0911222333' }] }),
    );

    component.loadData('123');

    expect(component.emrs.length).toBe(1);
    expect(component.emrs.at(0).disabled).toBe(true);
    expect(component.form.disabled).toBe(true);
  });

  it('身分證字號長度不正確時，以提示框告知並中止存檔', async () => {
    const { component, mockApiService } = await setup();
    const showConfirm = jest.spyOn(component, 'showConfirm').mockReturnValue({} as never);
    component.form.enable();
    component.form.controls.identityNo.setValue('A12345');

    component.onSave();

    expect(showConfirm).toHaveBeenCalledWith('身分證字數不正確', false);
    expect(mockApiService.post).not.toHaveBeenCalled();
  });

  describe('toggleStatus()', () => {
    it('啟用中確認停用且成功時，應以現有 ver 呼叫 status API，並用回傳值更新 status 與 ver', async () => {
      const { component, mockApiService } = await setup({ initialStatus: 'ACTIVE', confirm: of(true) });

      component.toggleStatus();

      expect(mockApiService.post).toHaveBeenCalledWith('member/status', { pk: '123', status: 'INACTIVE', ver: 3 });
      expect(component.form.get('status')?.value).toBe('INACTIVE');
      expect(component.form.get('ver')?.value).toBe(4);
      expect(component.isSubmitting()).toBe(false);
    });

    it('停用中確認啟用時，應送出 status 為 ACTIVE', async () => {
      const { component, mockApiService } = await setup({
        initialStatus: 'INACTIVE',
        confirm: of(true),
        post: of(memberRow('ACTIVE', 4)),
      });

      component.toggleStatus();

      expect(mockApiService.post).toHaveBeenCalledWith('member/status', { pk: '123', status: 'ACTIVE', ver: 3 });
      expect(component.form.get('status')?.value).toBe('ACTIVE');
    });

    it('取消確認框時，不呼叫 API 且解除 isSubmitting 鎖定', async () => {
      const { component, mockApiService } = await setup({ initialStatus: 'ACTIVE', confirm: of(false) });

      component.toggleStatus();

      expect(mockApiService.post).not.toHaveBeenCalled();
      expect(component.form.get('status')?.value).toBe('ACTIVE');
      expect(component.isSubmitting()).toBe(false);
    });

    it('API 失敗時，應重新載入資料並解除 isSubmitting 鎖定', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => undefined);
      const { component, mockApiService } = await setup({
        initialStatus: 'ACTIVE',
        confirm: of(true),
        post: throwError(() => new HttpErrorResponse({ status: 409 })),
      });
      mockApiService.get.mockClear();

      component.toggleStatus();

      expect(mockApiService.get).toHaveBeenCalledWith('member/123');
      expect(component.isSubmitting()).toBe(false);
    });

    it('送出中 (isSubmitting) 時，忽略重複點擊', async () => {
      const { component, mockApiService, mockDialog } = await setup({ initialStatus: 'ACTIVE', confirm: of(true) });
      component.isSubmitting.set(true);

      component.toggleStatus();

      expect(mockDialog.open).not.toHaveBeenCalled();
      expect(mockApiService.post).not.toHaveBeenCalled();
    });
  });

  describe('毛孩／消費紀錄頁籤', () => {
    const request = { page: 0, size: 100, sort: null };

    it('毛孩：依會員 pk 篩選且含停用', async () => {
      const { component } = await setup();
      const apollo = TestBed.inject(ApolloTestingController);

      component.petFetcher()!(request).subscribe();

      const op = apollo.expectOne(PETS_QUERY);
      expect(op.operation.variables).toMatchObject({
        includeInactive: true,
        filters: [{ field: 'memberUid', op: 'EQ', value: '123' }],
        page: 0,
        size: 100,
      });
    });

    it('消費紀錄：依會員 pk 篩選並排除已取消', async () => {
      const { component } = await setup();
      const apollo = TestBed.inject(ApolloTestingController);

      component.orderFetcher()!(request).subscribe();

      expect(apollo.expectOne(SVCORDERS_QUERY).operation.variables).toMatchObject({
        filters: [
          { field: 'memberUid', op: 'EQ', value: '123' },
          { field: 'status', op: 'NE', value: 'CANCELLED' },
        ],
      });
    });

    it('雙擊開啟毛孩與訂單的編輯頁', async () => {
      const { component } = await setup();
      const tabService = TestBed.inject(TabService);

      component.openPet({ pk: 'p1', name: '小白' } as never);
      component.openOrder({ pk: 'o1', svcorderId: 'S001' } as SvcorderRow);

      expect(tabService.openEditTab).toHaveBeenCalledWith('/pet/p1', '毛孩資料(小白)');
      expect(tabService.openEditTab).toHaveBeenCalledWith('/svcorder/o1', '訂單查詢(S001)');
    });
  });
});
