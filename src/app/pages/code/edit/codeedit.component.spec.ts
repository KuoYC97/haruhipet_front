import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { TranslateModule } from '@ngx-translate/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';

import { CodeEditComponent } from './codeedit.component';
import { ApiService } from '../../../core/services/api/api.service';
import { TabService } from '../../../core/services/tab/tab.service';
import { CodeEntity, CodeStatus } from '../../../models/code.model';

function codeRow(status: CodeStatus, ver = 3): CodeEntity {
  return { pk: 'pk_code', codeId: 'A001', name: '體型', status, ver, items: [] };
}

describe('CodeEditComponent', () => {
  async function setup(options: {
    initialStatus: CodeStatus;
    confirm: Observable<boolean>;
    post?: Observable<CodeEntity>;
  }) {
    const mockApiService = {
      get: jest.fn().mockReturnValue(of(codeRow(options.initialStatus))),
      post: jest.fn().mockReturnValue(options.post ?? of(codeRow('INACTIVE', 4))),
      postText: jest.fn().mockReturnValue(of('')),
    };
    const mockDialog = { open: jest.fn().mockReturnValue({ afterClosed: () => options.confirm }) };

    await TestBed.configureTestingModule({
      imports: [CodeEditComponent, TranslateModule.forRoot(), NoopAnimationsModule],
      providers: [
        { provide: ApiService, useValue: mockApiService },
        {
          provide: TabService,
          useValue: {
            openedTabs: jest.fn().mockReturnValue([]),
            addTab: jest.fn(),
            updateTab: jest.fn(),
            closeTab: jest.fn(),
          },
        },
        { provide: Router, useValue: { url: '/code/pk_code?mode=b', navigate: jest.fn() } },
        { provide: ActivatedRoute, useValue: { params: of({ pk: 'pk_code' }), queryParams: of({ mode: 'b' }) } },
      ],
    })
      // 元件自己 import 了 MatDialogModule，單靠 providers 會被元件層的真實 MatDialog 蓋過
      .overrideProvider(MatDialog, { useValue: mockDialog })
      .compileComponents();

    const fixture = TestBed.createComponent(CodeEditComponent);
    fixture.detectChanges();

    return { component: fixture.componentInstance, mockApiService, mockDialog };
  }

  describe('明細代碼不可重複（彈窗內即時檢查）', () => {
    async function withItems(...codes: string[]) {
      const { component } = await setup({ initialStatus: 'ACTIVE', confirm: of(false) });
      codes.forEach((codeItemId) =>
        component.items.push(component.createItemGroup({ codeItemId, name: codeItemId, seq: 0, status: 'ACTIVE' })),
      );
      return component;
    }

    it('新增時代碼與既有明細相同，欄位帶錯誤訊息', async () => {
      const component = await withItems('A', 'B');
      component['editingCodeItemId'] = null;
      const control = component.dialogForm.controls.codeItemId;

      control.setValue('A');

      expect(control.errors?.['server']).toBe('同一類別內代碼重複');
    });

    it('編輯時維持自己原本的代碼不算重複', async () => {
      const component = await withItems('A', 'B');
      component['editingCodeItemId'] = 'A';
      const control = component.dialogForm.controls.codeItemId;

      control.setValue('A');

      expect(control.errors).toBeNull();
    });

    it('編輯時改成另一筆明細的代碼算重複', async () => {
      const component = await withItems('A', 'B');
      component['editingCodeItemId'] = 'A';
      const control = component.dialogForm.controls.codeItemId;

      control.setValue('B');

      expect(control.errors?.['server']).toBe('同一類別內代碼重複');
    });

    it('代碼不重複時通過', async () => {
      const component = await withItems('A');
      const control = component.dialogForm.controls.codeItemId;

      control.setValue('C');

      expect(control.errors).toBeNull();
    });
  });

  describe('toggleStatus()', () => {
    it('啟用中確認停用且成功時，應以現有 ver 呼叫 status API，並用回傳值更新 status 與 ver', async () => {
      const { component, mockApiService } = await setup({ initialStatus: 'ACTIVE', confirm: of(true) });

      component.toggleStatus();

      expect(mockApiService.post).toHaveBeenCalledWith('code/status', { pk: 'pk_code', status: 'INACTIVE', ver: 3 });
      expect(component.form.get('status')?.value).toBe('INACTIVE');
      expect(component.form.get('ver')?.value).toBe(4);
      expect(component.isSubmitting()).toBe(false);
    });

    it('停用中確認啟用時，應送出 status 為 ACTIVE', async () => {
      const { component, mockApiService } = await setup({
        initialStatus: 'INACTIVE',
        confirm: of(true),
        post: of(codeRow('ACTIVE', 4)),
      });

      component.toggleStatus();

      expect(mockApiService.post).toHaveBeenCalledWith('code/status', { pk: 'pk_code', status: 'ACTIVE', ver: 3 });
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

      expect(mockApiService.get).toHaveBeenCalledWith('code/pk_code');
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
});
