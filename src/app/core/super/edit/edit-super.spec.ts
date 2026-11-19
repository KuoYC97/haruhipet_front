import { Component, TemplateRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, ActivatedRoute } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { of, BehaviorSubject, Observable, Subject, throwError } from 'rxjs';
import { EditSuper } from './edit-super';
import { ApiService } from '../../services/api/api.service';
import { TabService } from '../../services/tab/tab.service';
import { MatDialog } from '@angular/material/dialog';
import { ConfirmDialogComponent } from '../../../shared/edit/confirm-dialog/confirm-dialog';
import { HttpErrorResponse } from '@angular/common/http';

interface TestEntity {
  pk?: string;
  id?: string;
  name?: string;
  label?: string;
}

@Component({
  imports: [ReactiveFormsModule],
  template: `
    <ng-template #dialogTemplate></ng-template>
  `,
})
class DummyEditComponent extends EditSuper<TestEntity> {
  form = this.fb.group({
    id: ['', Validators.required],
    name: [''],
  });

  override dialogForm = this.fb.group({
    detail: [''],
  });
}

/** 顯示名稱不叫 name 的模組（如 menu 用 label）覆寫 titleField 的情境 */
@Component({
  imports: [ReactiveFormsModule],
  template: `
    <ng-template #dialogTemplate></ng-template>
  `,
})
class DummyLabelEditComponent extends EditSuper<TestEntity> {
  form = this.fb.group({
    id: ['', Validators.required],
    label: [''],
  });

  protected override titleField: keyof TestEntity = 'label';
}

describe('EditSuper', () => {
  let component: DummyEditComponent;
  let fixture: ComponentFixture<DummyEditComponent>;
  let mockApiService: { get: jest.Mock; post: jest.Mock; postText: jest.Mock };
  let mockTabService: { openedTabs: jest.Mock; addTab: jest.Mock; updateTab: jest.Mock; closeTab: jest.Mock };
  let mockRouter: { url: string; navigate: jest.Mock };
  let mockDialog: { open: jest.Mock };
  let mockDialogRef: { afterClosed: jest.Mock };
  let paramsSubject: BehaviorSubject<Record<string, string>>;
  let queryParamsSubject: BehaviorSubject<Record<string, string>>;

  beforeEach(async () => {
    mockApiService = {
      get: jest.fn().mockReturnValue(of({})),
      post: jest.fn().mockReturnValue(of({})),
      postText: jest.fn().mockReturnValue(of('')),
    };

    mockTabService = {
      openedTabs: jest.fn().mockReturnValue([
        { path: '/test-base', label: 'Test Title' },
        { path: '/test-base/add', label: 'Test Title(新增)' },
        { path: '/test-base/123', label: 'Test Title(Data)' },
      ]),
      addTab: jest.fn(),
      updateTab: jest.fn(),
      closeTab: jest.fn(),
    };

    mockRouter = {
      url: '/test-base/123?mode=b',
      navigate: jest.fn(),
    };

    mockDialogRef = {
      afterClosed: jest.fn().mockReturnValue(of(true)),
    };

    mockDialog = {
      open: jest.fn().mockReturnValue(mockDialogRef),
    };

    paramsSubject = new BehaviorSubject<Record<string, string>>({ pk: '123' });
    queryParamsSubject = new BehaviorSubject<Record<string, string>>({ mode: 'b' });

    await TestBed.configureTestingModule({
      imports: [DummyEditComponent, ReactiveFormsModule],
      providers: [
        FormBuilder,
        { provide: ApiService, useValue: mockApiService },
        { provide: TabService, useValue: mockTabService },
        { provide: Router, useValue: mockRouter },
        { provide: MatDialog, useValue: mockDialog },
        {
          provide: ActivatedRoute,
          useValue: {
            params: paramsSubject.asObservable(),
            queryParams: queryParamsSubject.asObservable(),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DummyEditComponent);
    component = fixture.componentInstance;

    // 初始化元件，使 toSignal 和 constructor effect 生效
    fixture.detectChanges();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('應該成功建立 DummyEditComponent', () => {
    expect(component).toBeTruthy();
    expect(component.form).toBeDefined();
  });

  describe('初始化與 Effect (createData / loadData)', () => {
    it('當 mode 為 a (新增) 時，應呼叫 createData 並致能表單', () => {
      mockApiService.get.mockReturnValue(of({ id: 'NEW_ID', name: 'New' }));

      paramsSubject.next({});
      queryParamsSubject.next({ mode: 'a' });
      fixture.detectChanges();

      expect(mockApiService.get).toHaveBeenCalledWith('test-base/create');
      expect(component.form.value.id).toBe('NEW_ID');
      expect(component.form.enabled).toBe(true);
    });

    it('當 mode 為 m (編輯) 時，應呼叫 loadData 並致能表單', () => {
      mockApiService.get.mockReturnValue(of({ id: '123', name: 'Edit Mode' }));

      paramsSubject.next({ pk: '123' });
      queryParamsSubject.next({ mode: 'm' });
      fixture.detectChanges();

      expect(mockApiService.get).toHaveBeenCalledWith('test-base/123');
      expect(component.form.value.name).toBe('Edit Mode');
      expect(component.form.enabled).toBe(true);
    });

    it('當 mode 為 b (瀏覽) 時，應呼叫 loadData 並禁用表單', () => {
      mockApiService.get.mockReturnValue(of({ id: '123', name: 'Read Mode' }));

      paramsSubject.next({ pk: '123' });
      queryParamsSubject.next({ mode: 'b' });
      fixture.detectChanges();

      expect(mockApiService.get).toHaveBeenCalledWith('test-base/123');
      expect(component.form.disabled).toBe(true);
    });

    it.each<Record<string, string>>([{}, { mode: 'x' }])(
      '網址沒帶 mode 或值不合法 (%o) 時，視為瀏覽模式並禁用表單',
      (query) => {
        queryParamsSubject.next({ mode: 'm' });
        fixture.detectChanges();

        paramsSubject.next({ pk: '123' });
        queryParamsSubject.next(query);
        fixture.detectChanges();

        expect(component.mode()).toBe('b');
        expect(mockApiService.get).toHaveBeenCalledWith('test-base/123');
        expect(component.form.disabled).toBe(true);
      },
    );
  });

  describe('loadData() 錯誤處理', () => {
    beforeEach(() => jest.spyOn(console, 'error').mockImplementation(() => undefined));

    it('查無資料 (404) 時，關閉目前分頁', () => {
      mockApiService.get.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 404 })));

      component.loadData('123');

      expect(mockTabService.closeTab).toHaveBeenCalledWith('/test-base/123');
    });

    it('查無資料 (404) 但分頁清單沒有此頁（書籤／直接輸入網址）時，導向該模組查詢頁', () => {
      mockTabService.openedTabs.mockReturnValue([]);
      mockApiService.get.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 404 })));

      component.loadData('123');

      expect(mockTabService.closeTab).not.toHaveBeenCalled();
      expect(mockRouter.navigate).toHaveBeenCalledWith(['/test-base/query']);
    });

    it('取消編輯後重新載入時查無資料 (404)，同樣關閉分頁', () => {
      queryParamsSubject.next({ mode: 'm' });
      fixture.detectChanges();
      mockApiService.get.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 404 })));

      component.onCancel();
      // 模擬 router.navigate 生效：網址改為 mode=b，effect 依此重新載入
      queryParamsSubject.next({ mode: 'b' });
      fixture.detectChanges();

      expect(mockTabService.closeTab).toHaveBeenCalledWith('/test-base/123');
    });

    it('其他錯誤（如 500）時，保留分頁', () => {
      mockApiService.get.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500 })));

      component.loadData('123');

      expect(mockTabService.closeTab).not.toHaveBeenCalled();
    });
  });

  describe('onCancel()', () => {
    it('取消新增 (mode: a) 時，應關閉目前分頁', () => {
      paramsSubject.next({});
      queryParamsSubject.next({ mode: 'a' });
      mockRouter.url = '/test-base/add?mode=a';
      fixture.detectChanges();

      mockDialogRef.afterClosed.mockReturnValue(of(true)); // 確定取消

      component.onCancel();

      expect(mockDialog.open).toHaveBeenCalledWith(ConfirmDialogComponent, expect.anything());
      expect(mockTabService.closeTab).toHaveBeenCalledWith('/test-base/add');
    });

    it('取消編輯 (mode: m) 時，應更新分頁回瀏覽模式並重新載入資料', () => {
      paramsSubject.next({ pk: '123' });
      queryParamsSubject.next({ mode: 'm' });
      mockRouter.url = '/test-base/123?mode=m';
      fixture.detectChanges();

      mockDialogRef.afterClosed.mockReturnValue(of(true)); // 確定取消
      mockApiService.get.mockReturnValue(of({})); // loadData 模擬
      mockApiService.get.mockClear(); // 只計算取消之後的載入次數

      component.onCancel();
      // 模擬 router.navigate 生效：網址改為 mode=b，effect 依此重新載入
      queryParamsSubject.next({ mode: 'b' });
      fixture.detectChanges();

      expect(mockTabService.updateTab).toHaveBeenCalledWith(
        '/test-base/123',
        expect.objectContaining({
          queryParams: expect.objectContaining({ mode: 'b' }),
        }),
      );
      expect(mockRouter.navigate).toHaveBeenCalledWith([], expect.objectContaining({ queryParams: { mode: 'b' } }));
      // 只載入一次（由 effect），不重複發請求
      expect(mockApiService.get).toHaveBeenCalledTimes(1);
      expect(mockApiService.get).toHaveBeenCalledWith('test-base/123');
    });

    it('若在取消對話框點擊否，則不執行任何動作', () => {
      mockDialogRef.afterClosed.mockReturnValue(of(false)); // 取消
      component.onCancel();
      expect(mockTabService.closeTab).not.toHaveBeenCalled();
      expect(mockTabService.updateTab).not.toHaveBeenCalled();
    });
  });

  describe('onSave()', () => {
    it('表單無效時，應阻止儲存並 markAllAsTouched', () => {
      paramsSubject.next({ pk: '123' });
      queryParamsSubject.next({ mode: 'm' });
      fixture.detectChanges();

      component.form.patchValue({ id: '' }); // 缺少必填欄位

      component.onSave();

      expect(mockDialog.open).toHaveBeenCalledTimes(1);
      expect(mockDialog.open).toHaveBeenCalledWith(ConfirmDialogComponent, {
        data: { message: '尚有欄位未填寫或格式不正確', showCancel: false },
      });
      expect(mockApiService.post).not.toHaveBeenCalled();
      expect(component.form.touched).toBe(true);
    });

    it('確認框訊息取自 saveConfirmMessage()，子類別可覆寫', () => {
      component.form.patchValue({ id: 'V1' });
      jest
        .spyOn(component as unknown as { saveConfirmMessage: () => unknown }, 'saveConfirmMessage')
        .mockReturnValue(of('自訂訊息'));
      mockDialogRef.afterClosed.mockReturnValue(of(false));

      component.onSave();

      expect(mockDialog.open).toHaveBeenCalledWith(ConfirmDialogComponent, { data: { message: '自訂訊息' } });
    });

    it('防止連續點擊 (isSubmitting)', () => {
      component.form.patchValue({ id: 'V1' });
      component.isSubmitting.set(true);

      component.onSave();

      expect(mockDialog.open).not.toHaveBeenCalled();
    });

    it('開啟確認框後、使用者尚未回應前，isSubmitting 應已鎖定，避免使用者趁隙觸發第二個動作', () => {
      component.form.patchValue({ id: 'V1' });
      const afterClosed$ = new Subject<boolean>();
      mockDialogRef.afterClosed.mockReturnValue(afterClosed$);

      component.onSave();

      expect(component.isSubmitting()).toBe(true);
    });

    it('取消儲存時，應解除 isSubmitting 鎖定', () => {
      component.form.patchValue({ id: 'V1' });
      mockDialogRef.afterClosed.mockReturnValue(of(false));

      component.onSave();

      expect(mockApiService.post).not.toHaveBeenCalled();
      expect(component.isSubmitting()).toBe(false);
    });

    it('確定儲存且成功時，應呼叫 save API 並導向瀏覽模式 (新增成功後跳轉 pk)', () => {
      component.form.patchValue({ id: 'V1', name: 'NameV1' });
      paramsSubject.next({});
      queryParamsSubject.next({ mode: 'a' });
      fixture.detectChanges();

      mockDialogRef.afterClosed.mockReturnValue(of(true));
      const mockSaveRes = { pk: '999', name: 'NameV1' };
      mockApiService.post.mockReturnValue(of(mockSaveRes));

      component.onSave();

      expect(component.isSubmitting()).toBe(false); // 執行完應解除鎖定
      expect(mockApiService.post).toHaveBeenCalledWith('test-base/save', { id: 'V1', name: 'NameV1' });

      // 更新 Tab
      expect(mockTabService.updateTab).toHaveBeenCalled();
      // 導向 b mode
      expect(mockRouter.navigate).toHaveBeenCalledWith(
        ['../', '999'],
        expect.objectContaining({ queryParams: { mode: 'b' } }),
      );
    });

    it('存檔後的分頁標題預設取 name 欄位', () => {
      component.form.patchValue({ id: 'V1', name: '基本美容' });
      mockDialogRef.afterClosed.mockReturnValue(of(true));
      mockApiService.post.mockReturnValue(of({ pk: '123', name: '基本美容' }));

      component.onSave();

      expect(mockTabService.updateTab).toHaveBeenCalledWith(
        '/test-base/123',
        expect.objectContaining({ label: 'Test Title(基本美容)' }),
      );
    });

    it('存檔成功後不以回傳值填表單，由切換為瀏覽模式時重新載入', () => {
      component.form.patchValue({ id: 'V1', name: '送出值' });
      mockDialogRef.afterClosed.mockReturnValue(of(true));
      mockApiService.post.mockReturnValue(of({ pk: '123', id: 'V1', name: '回傳值' }));

      component.onSave();

      expect(component.form.controls['name'].value).toBe('送出值');
    });

    it('儲存失敗時，應捕捉錯誤且解除 isSubmitting 鎖定', () => {
      jest.spyOn(console, 'error').mockImplementation(() => undefined);
      component.form.patchValue({ id: 'V1' });
      mockDialogRef.afterClosed.mockReturnValue(of(true));

      const errorRes = new HttpErrorResponse({ error: 'Server Error', status: 500 });
      mockApiService.post.mockReturnValue(throwError(() => errorRes));

      component.onSave();

      expect(console.error).toHaveBeenCalled();
      expect(component.isSubmitting()).toBe(false); // 必須解鎖
    });
  });

  describe('titleField 覆寫', () => {
    let labelComponent: DummyLabelEditComponent;

    beforeEach(async () => {
      TestBed.resetTestingModule();

      await TestBed.configureTestingModule({
        imports: [DummyLabelEditComponent, ReactiveFormsModule],
        providers: [
          FormBuilder,
          { provide: ApiService, useValue: mockApiService },
          { provide: TabService, useValue: mockTabService },
          { provide: Router, useValue: mockRouter },
          { provide: MatDialog, useValue: mockDialog },
          {
            provide: ActivatedRoute,
            useValue: {
              params: paramsSubject.asObservable(),
              queryParams: queryParamsSubject.asObservable(),
            },
          },
        ],
      }).compileComponents();

      const labelFixture = TestBed.createComponent(DummyLabelEditComponent);
      labelComponent = labelFixture.componentInstance;
      labelFixture.detectChanges();
    });

    it('覆寫 titleField 後，存檔的分頁標題改取該欄位而非 name', () => {
      labelComponent.form.patchValue({ id: 'V1', label: '選單管理' });
      mockDialogRef.afterClosed.mockReturnValue(of(true));
      // response 同時帶 name，titleField 沒生效的話標題會變成「不該用到的值」
      mockApiService.post.mockReturnValue(of({ pk: '123', label: '選單管理', name: '不該用到的值' }));

      labelComponent.onSave();

      expect(mockTabService.updateTab).toHaveBeenCalledWith(
        '/test-base/123',
        expect.objectContaining({ label: 'Test Title(選單管理)' }),
      );
    });
  });

  describe('onDelete()', () => {
    it('無 pk (如新增模式) 時，不執行動作', () => {
      paramsSubject.next({});
      queryParamsSubject.next({ mode: 'a' });
      fixture.detectChanges();

      component.onDelete();
      expect(mockDialog.open).not.toHaveBeenCalled();
    });

    it('開啟確認框後、使用者尚未回應前，isSubmitting 應已鎖定，避免使用者趁隙觸發第二個動作', () => {
      paramsSubject.next({ pk: '123' });
      queryParamsSubject.next({ mode: 'b' });
      fixture.detectChanges();

      const afterClosed$ = new Subject<boolean>();
      mockDialogRef.afterClosed.mockReturnValue(afterClosed$);

      component.onDelete();

      expect(component.isSubmitting()).toBe(true);
    });

    it('取消刪除時，應解除 isSubmitting 鎖定', () => {
      paramsSubject.next({ pk: '123' });
      queryParamsSubject.next({ mode: 'b' });
      fixture.detectChanges();

      mockDialogRef.afterClosed.mockReturnValue(of(false));

      component.onDelete();

      expect(mockApiService.postText).not.toHaveBeenCalled();
      expect(component.isSubmitting()).toBe(false);
    });

    it('確定刪除時，呼叫 API 並關閉 Tab', () => {
      paramsSubject.next({ pk: '123' });
      queryParamsSubject.next({ mode: 'b' });
      mockRouter.url = '/test-base/123?mode=b';
      fixture.detectChanges();

      mockDialogRef.afterClosed.mockReturnValue(of(true));
      mockApiService.postText.mockReturnValue(of('OK'));

      const showConfirm = jest.spyOn(component, 'showConfirm');
      component.onDelete();

      expect(mockApiService.postText).toHaveBeenCalledWith('test-base/delete', '123');
      expect(showConfirm).toHaveBeenCalledWith('刪除成功', false);
      expect(mockTabService.closeTab).toHaveBeenCalledWith('/test-base/123');
      expect(component.isSubmitting()).toBe(false); // 必須解鎖
    });

    it('刪除失敗時，應捕捉錯誤、不關閉 Tab 且解除 isSubmitting 鎖定', () => {
      jest.spyOn(console, 'error').mockImplementation(() => undefined);
      paramsSubject.next({ pk: '123' });
      queryParamsSubject.next({ mode: 'b' });
      mockRouter.url = '/test-base/123?mode=b';
      fixture.detectChanges();

      mockDialogRef.afterClosed.mockReturnValue(of(true));
      mockApiService.postText.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500 })));

      component.onDelete();

      expect(console.error).toHaveBeenCalled();
      expect(mockTabService.closeTab).not.toHaveBeenCalled();
      expect(component.isSubmitting()).toBe(false);
    });
  });

  describe('onEdit()', () => {
    it('點擊編輯按鈕時，更新 Query Params 切換至 mode=m', () => {
      component.onEdit();

      expect(mockTabService.updateTab).toHaveBeenCalledWith(
        '/test-base/123',
        expect.objectContaining({
          queryParams: expect.objectContaining({ mode: 'm' }),
        }),
      );
      expect(mockRouter.navigate).toHaveBeenCalledWith([], expect.objectContaining({ queryParams: { mode: 'm' } }));
    });
  });

  describe('onAdd()', () => {
    it('點擊新增按鈕時，開啟新分頁並導向 /add', () => {
      component.onAdd();

      expect(mockTabService.addTab).toHaveBeenCalledWith(
        expect.objectContaining({
          path: '/test-base/add',
          queryParams: { mode: 'a' },
        }),
      );
      expect(mockRouter.navigate).toHaveBeenCalledWith(
        ['../', 'add'],
        expect.objectContaining({ queryParams: { mode: 'a' } }),
      );
    });
  });

  describe('openDlg (Sub-Dialog 邏輯)', () => {
    it('瀏覽模式 (mode=b) 時禁止開啟對話框，回傳 of(null)', (done) => {
      paramsSubject.next({ pk: '123' });
      queryParamsSubject.next({ mode: 'b' });
      fixture.detectChanges();

      component.openDlg().subscribe((res) => {
        expect(res).toBeNull();
        expect(mockDialog.open).not.toHaveBeenCalled();
        done();
      });
    });

    it('有給 rowData 時 (編輯明細)，設為 m 模式，patchValue 並開啟對話框', (done) => {
      paramsSubject.next({ pk: '123' });
      queryParamsSubject.next({ mode: 'm' });
      fixture.detectChanges();

      component.openDlg({ detail: 'Some Detail' }).subscribe(() => {
        expect(component.editDlgMode()).toBe('m');
        expect(component.dialogForm?.value.detail).toBe('Some Detail');
        expect(mockDialog.open).toHaveBeenCalledWith(component.dialogTemplate, expect.anything());
        done();
      });
    });

    it('編輯明細時，列資料沒有的欄位還原為初始值，不殘留上一次開窗的值', (done) => {
      paramsSubject.next({ pk: '123' });
      queryParamsSubject.next({ mode: 'm' });
      fixture.detectChanges();

      component.dialogForm?.patchValue({ detail: 'Old' }); // 上一列留下的舊值

      component.openDlg({}).subscribe(() => {
        expect(component.dialogForm?.value.detail).toBe('');
        done();
      });
    });

    it('沒給 rowData 時 (新增明細)，設為 a 模式，還原為宣告的初始值並開啟對話框', (done) => {
      paramsSubject.next({ pk: '123' });
      queryParamsSubject.next({ mode: 'm' });
      fixture.detectChanges();

      component.dialogForm?.patchValue({ detail: 'Old' }); // 上一筆留下的舊值

      component.openDlg().subscribe(() => {
        expect(component.editDlgMode()).toBe('a');
        expect(component.dialogForm?.value.detail).toBe(''); // 還原為 fb.group 宣告的 ''，不是 null
        expect(mockDialog.open).toHaveBeenCalledWith(component.dialogTemplate, expect.anything());
        done();
      });
    });
  });

  describe('createOpenDlg()（多子表各自開不同彈窗）', () => {
    const templateA = { name: 'A' } as unknown as TemplateRef<unknown>;
    const templateB = { name: 'B' } as unknown as TemplateRef<unknown>;

    beforeEach(() => {
      paramsSubject.next({ pk: '123' });
      queryParamsSubject.next({ mode: 'm' });
      fixture.detectChanges();
    });

    it('瀏覽模式 (mode: b) 時不開窗，回傳 null', (done) => {
      queryParamsSubject.next({ mode: 'b' });
      fixture.detectChanges();

      component
        .createOpenDlg(() => templateA)()
        .subscribe((result) => {
          expect(result).toBeNull();
          expect(mockDialog.open).not.toHaveBeenCalled();
          done();
        });
    });

    it('取不到樣板時不開窗，回傳 null', (done) => {
      component
        .createOpenDlg(() => undefined)()
        .subscribe((result) => {
          expect(result).toBeNull();
          expect(mockDialog.open).not.toHaveBeenCalled();
          done();
        });
    });

    it('有給 rowData 時，設為 m 模式，patchValue 到指定表單，並開啟指定樣板', (done) => {
      const form = new FormBuilder().group({ name: [''] });

      component
        .createOpenDlg(
          () => templateA,
          form,
        )({ name: '柴犬' })
        .subscribe(() => {
          expect(component.editDlgMode()).toBe('m');
          expect(form.value.name).toBe('柴犬');
          expect(mockDialog.open).toHaveBeenCalledWith(templateA, { maxWidth: '95vw', disableClose: true });
          done();
        });
    });

    it('沒給 rowData 時，設為 a 模式，還原指定表單為初始值，並開啟指定樣板', (done) => {
      const form = new FormBuilder().group({ name: [null as string | null] });
      const openDlg = component.createOpenDlg(() => templateA, form);
      form.patchValue({ name: '舊值' }); // 上一筆留下的舊值

      openDlg().subscribe(() => {
        expect(component.editDlgMode()).toBe('a');
        expect(form.value.name).toBeNull();
        expect(mockDialog.open).toHaveBeenCalledWith(templateA, { maxWidth: '95vw', disableClose: true });
        done();
      });
    });

    it('表單宣告了預設值時，編輯一筆後再新增，欄位回到預設值而非 null', () => {
      const form = new FormBuilder().group({ name: [null as string | null], seq: [0 as number | null] });
      const openDlg = component.createOpenDlg(() => templateA, form);

      openDlg({ name: '柴犬', seq: 5 }).subscribe();
      expect(form.value.seq).toBe(5);

      openDlg().subscribe();
      expect(form.value).toEqual({ name: null, seq: 0 });
    });

    it('兩個開窗函式各自開自己的樣板與表單，互不影響', () => {
      const formA = new FormBuilder().group({ name: [''] });
      const formB = new FormBuilder().group({ fee: [null as number | null] });
      const openA = component.createOpenDlg(() => templateA, formA);
      const openB = component.createOpenDlg(() => templateB, formB);

      openA({ name: '體型甲' }).subscribe();
      openB({ fee: 800 }).subscribe();

      expect(mockDialog.open).toHaveBeenNthCalledWith(1, templateA, expect.anything());
      expect(mockDialog.open).toHaveBeenNthCalledWith(2, templateB, expect.anything());
      expect(formA.value.name).toBe('體型甲');
      expect(formB.value.fee).toBe(800);
    });

    it('樣板在呼叫當下才取得（支援 ViewChild 晚於欄位初始化）', () => {
      const holder: { template?: TemplateRef<unknown> } = {};
      const open = component.createOpenDlg(() => holder.template);

      open().subscribe();
      expect(mockDialog.open).not.toHaveBeenCalled();

      holder.template = templateA;
      open().subscribe();
      expect(mockDialog.open).toHaveBeenCalledWith(templateA, expect.anything());
    });

    it('彈窗關閉的結果原樣回傳', (done) => {
      mockDialogRef.afterClosed.mockReturnValue(of({ name: '結果' }));

      component
        .createOpenDlg(() => templateA)()
        .subscribe((result) => {
          expect(result).toEqual({ name: '結果' });
          done();
        });
    });
  });
});

interface StatusEntity {
  pk?: string;
  name?: string;
  status?: string;
  ver?: number;
}

@Component({
  imports: [ReactiveFormsModule],
  template: ``,
})
class DummyStatusEditComponent extends EditSuper<StatusEntity> {
  form = this.fb.group({
    pk: [''],
    name: [''],
    status: [''],
    ver: [0],
  });

  protected override statusSubject = '此測試資料';
}

describe('EditSuper.toggleStatus()', () => {
  function row(status: string, ver = 3): StatusEntity {
    return { pk: '123', name: 'N', status, ver };
  }

  async function setup(options: { initialStatus: string; confirm: Observable<boolean>; post?: Observable<unknown> }) {
    const mockApiService = {
      get: jest.fn().mockReturnValue(of(row(options.initialStatus))),
      post: jest.fn().mockReturnValue(options.post ?? of(row('INACTIVE', 4))),
      postText: jest.fn(),
    };
    const mockDialog = { open: jest.fn().mockReturnValue({ afterClosed: () => options.confirm }) };

    await TestBed.configureTestingModule({
      imports: [DummyStatusEditComponent],
      providers: [
        { provide: ApiService, useValue: mockApiService },
        { provide: TabService, useValue: { openedTabs: jest.fn().mockReturnValue([]) } },
        { provide: Router, useValue: { url: '/test-base/123?mode=b', navigate: jest.fn() } },
        { provide: MatDialog, useValue: mockDialog },
        {
          provide: ActivatedRoute,
          useValue: { params: of({ pk: '123' }), queryParams: of({ mode: 'b' }) },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(DummyStatusEditComponent);
    fixture.detectChanges();

    return { component: fixture.componentInstance, mockApiService, mockDialog };
  }

  it('isActive 依表單 status 欄位判斷，並隨欄位變動更新', async () => {
    const { component } = await setup({ initialStatus: 'ACTIVE', confirm: of(true) });
    expect(component.isActive()).toBe(true);

    component.form.patchValue({ status: 'INACTIVE' });
    expect(component.isActive()).toBe(false);
  });

  it('啟用中確認停用且成功時，以現有 ver 呼叫 status API，並用回傳值更新 status 與 ver', async () => {
    const { component, mockApiService } = await setup({ initialStatus: 'ACTIVE', confirm: of(true) });

    component.toggleStatus();

    expect(mockApiService.post).toHaveBeenCalledWith('test-base/status', { pk: '123', status: 'INACTIVE', ver: 3 });
    expect(component.form.get('status')?.value).toBe('INACTIVE');
    expect(component.form.get('ver')?.value).toBe(4);
    expect(component.isActive()).toBe(false);
    expect(component.isSubmitting()).toBe(false);
  });

  it('停用中確認啟用時，送出 status 為 ACTIVE', async () => {
    const { component, mockApiService } = await setup({
      initialStatus: 'INACTIVE',
      confirm: of(true),
      post: of(row('ACTIVE', 4)),
    });

    component.toggleStatus();

    expect(mockApiService.post).toHaveBeenCalledWith('test-base/status', { pk: '123', status: 'ACTIVE', ver: 3 });
    expect(component.isActive()).toBe(true);
  });

  it('確認訊息帶入 statusSubject', async () => {
    const { component, mockDialog } = await setup({ initialStatus: 'ACTIVE', confirm: of(false) });

    component.toggleStatus();

    expect(mockDialog.open).toHaveBeenCalledWith(
      ConfirmDialogComponent,
      expect.objectContaining({ data: expect.objectContaining({ message: '確定要停用此測試資料嗎？' }) }),
    );
  });

  it('取消確認框時，不呼叫 API 且解除 isSubmitting 鎖定', async () => {
    const { component, mockApiService } = await setup({ initialStatus: 'ACTIVE', confirm: of(false) });

    component.toggleStatus();

    expect(mockApiService.post).not.toHaveBeenCalled();
    expect(component.form.get('status')?.value).toBe('ACTIVE');
    expect(component.isSubmitting()).toBe(false);
  });

  it('API 失敗時，重新載入資料並解除 isSubmitting 鎖定', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const { component, mockApiService } = await setup({
      initialStatus: 'ACTIVE',
      confirm: of(true),
      post: throwError(() => new HttpErrorResponse({ status: 409 })),
    });
    mockApiService.get.mockClear();

    component.toggleStatus();

    expect(mockApiService.get).toHaveBeenCalledWith('test-base/123');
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

@Component({
  imports: [ReactiveFormsModule],
  template: ``,
})
class DummyEmrEditComponent extends EditSuper<TestEntity> {
  form = this.fb.group({
    name: [''],
    identityNo: [''],
    mobilePhone: ['0912345678', Validators.required],
    emrs: this.fb.array([this.fb.group({ name: [''] }), this.fb.group({ name: [''] })]),
  });
}

describe('EditSuper.onSave() 後端欄位驗證錯誤（Problem Details errors）', () => {
  const INVALID_FORM_MESSAGE = '尚有欄位未填寫或格式不正確';

  async function setup(errorBody: unknown) {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const mockApiService = {
      get: jest.fn().mockReturnValue(of({})),
      post: jest
        .fn()
        .mockReturnValue(
          throwError(() => new HttpErrorResponse({ error: errorBody, status: 400, statusText: 'Bad Request' })),
        ),
      postText: jest.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [DummyEmrEditComponent],
      providers: [
        { provide: ApiService, useValue: mockApiService },
        { provide: TabService, useValue: { openedTabs: jest.fn().mockReturnValue([]) } },
        { provide: Router, useValue: { url: '/test-base/123?mode=m', navigate: jest.fn() } },
        { provide: MatDialog, useValue: { open: jest.fn().mockReturnValue({ afterClosed: () => of(true) }) } },
        {
          provide: ActivatedRoute,
          useValue: { params: of({ pk: '123' }), queryParams: of({ mode: 'm' }) },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(DummyEmrEditComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.onSave();
    return component;
  }

  it('errors 的 field 對應到主表欄位時，該欄位標上 server 錯誤並設為 touched', async () => {
    const component = await setup({
      status: 400,
      detail: '身分證字數不正確',
      errors: [{ field: 'identityNo', message: '身分證字數不正確' }],
    });

    const control = component.form.get('identityNo');
    expect(control?.errors).toEqual({ server: '身分證字數不正確' });
    expect(control?.touched).toBe(true);
    expect(component.form.get('name')?.errors).toBeNull();
  });

  it('errors 的 field 為子表路徑（emrs[1].name）時，標到 FormArray 對應列的欄位', async () => {
    const component = await setup({
      status: 400,
      detail: '名稱不可空白',
      errors: [{ field: 'emrs[1].name', message: '名稱不可空白' }],
    });

    expect(component.form.get('emrs.1.name')?.errors).toEqual({ server: '名稱不可空白' });
    expect(component.form.get('emrs.0.name')?.errors).toBeNull();
  });

  it('errors 含表單沒有的欄位時略過該筆，其餘照常標記', async () => {
    const component = await setup({
      status: 400,
      detail: '資料有誤',
      errors: [
        { field: 'notInForm', message: '不存在的欄位' },
        { field: 'name', message: '名稱不可空白' },
      ],
    });

    expect(component.form.get('name')?.errors).toEqual({ server: '名稱不可空白' });
  });

  it('errors 內含格式不符的項目（null、field 非字串）時略過，不拋例外，其餘照常標記', async () => {
    const component = await setup({
      status: 400,
      detail: '資料有誤',
      errors: [null, { field: 1, message: 'x' }, { field: 'name', message: '名稱不可空白' }],
    });

    expect(component.form.get('name')?.errors).toEqual({ server: '名稱不可空白' });
  });

  it('被標上 server 錯誤後再次儲存，不被前端驗證擋下，重新送後端檢查', async () => {
    const component = await setup({
      status: 400,
      detail: '名稱不可空白',
      errors: [{ field: 'emrs[1].name', message: '名稱不可空白' }],
    });

    component.onSave();

    expect(TestBed.inject(MatDialog).open).not.toHaveBeenCalledWith(ConfirmDialogComponent, {
      data: { message: INVALID_FORM_MESSAGE, showCancel: false },
    });
    expect(TestBed.inject(ApiService).post).toHaveBeenCalledTimes(2);
  });

  it('再次儲存但在確認框取消時，保留 server 錯誤（未送出就不清除提示）', async () => {
    const component = await setup({
      status: 400,
      detail: '身分證字數不正確',
      errors: [{ field: 'identityNo', message: '身分證字數不正確' }],
    });
    (TestBed.inject(MatDialog).open as jest.Mock).mockReturnValue({ afterClosed: () => of(false) });

    component.onSave();

    expect(component.form.get('identityNo')?.errors).toEqual({ server: '身分證字數不正確' });
  });

  it('確認送出時清除 server 錯誤並發出狀態事件（子表 grid 據此重繪）', async () => {
    const component = await setup({
      status: 400,
      detail: '名稱不可空白',
      errors: [{ field: 'emrs[1].name', message: '名稱不可空白' }],
    });
    (TestBed.inject(ApiService).post as jest.Mock).mockReturnValue(
      throwError(() => new HttpErrorResponse({ error: { status: 409, detail: '已被修改' }, status: 409 })),
    );
    const statusSpy = jest.fn();
    component.form.get('emrs')?.statusChanges.subscribe(statusSpy);

    component.onSave();

    expect(component.form.get('emrs.1.name')?.errors).toBeNull();
    expect(statusSpy).toHaveBeenCalled();
  });

  it('確認送出時清除 server 錯誤不觸發 valueChanges（值沒變，不可引發頁面連動）', async () => {
    const component = await setup({
      status: 400,
      detail: '名稱不可空白',
      errors: [{ field: 'emrs[1].name', message: '名稱不可空白' }],
    });
    const valueSpy = jest.fn();
    component.form.valueChanges.subscribe(valueSpy);

    component.onSave();

    expect(valueSpy).not.toHaveBeenCalled();
  });

  it('帶 server 錯誤的欄位若前端驗證也不過（如必填被清空），仍被前端驗證擋下', async () => {
    const component = await setup({ status: 409, detail: '已被修改' });
    const control = component.form.get('mobilePhone');
    control?.setValue('');
    control?.setErrors({ server: '手機格式不正確' });

    component.onSave();

    expect(TestBed.inject(MatDialog).open).toHaveBeenCalledWith(ConfirmDialogComponent, {
      data: { message: INVALID_FORM_MESSAGE, showCancel: false },
    });
    expect(TestBed.inject(ApiService).post).toHaveBeenCalledTimes(1);
  });

  it('沒有 errors（非欄位驗證失敗，如 409）時，不動表單控制項', async () => {
    const component = await setup({ status: 409, detail: '這筆資料已被其他人修改，請重新載入後再試' });

    expect(component.form.get('name')?.errors).toBeNull();
    expect(component.form.get('name')?.touched).toBe(false);
  });
});
