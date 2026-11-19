import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { TranslateModule } from '@ngx-translate/core';
import { BehaviorSubject, firstValueFrom, of } from 'rxjs';

import { AdminEditComponent } from './adminedit.component';
import { ApiService } from '../../../core/services/api/api.service';
import { TabService } from '../../../core/services/tab/tab.service';
import { LoginService } from '../../../core/services/login/login.service';
import { AdminEntity } from '../../../models/admin.model';

type Mode = 'a' | 'm' | 'b';

describe('AdminEditComponent', () => {
  let component: AdminEditComponent;
  let fixture: ComponentFixture<AdminEditComponent>;
  let queryParams$: BehaviorSubject<{ mode: Mode }>;
  let mockApiService: { get: jest.Mock; post: jest.Mock; postText: jest.Mock };

  async function setup(mode: Mode) {
    queryParams$ = new BehaviorSubject<{ mode: Mode }>({ mode });
    mockApiService = {
      get: jest.fn().mockReturnValue(of({})),
      post: jest.fn().mockReturnValue(of({})),
      postText: jest.fn().mockReturnValue(of('')),
    };

    const mockTabService = {
      openedTabs: jest.fn().mockReturnValue([]),
      addTab: jest.fn(),
      updateTab: jest.fn(),
      closeTab: jest.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [AdminEditComponent, TranslateModule.forRoot(), NoopAnimationsModule],
      providers: [
        { provide: ApiService, useValue: mockApiService },
        { provide: TabService, useValue: mockTabService },
        { provide: Router, useValue: { url: `/admin/123?mode=${mode}`, navigate: jest.fn() } },
        { provide: MatDialog, useValue: { open: jest.fn().mockReturnValue({ afterClosed: () => of(false) }) } },
        {
          provide: ActivatedRoute,
          useValue: { params: of({ pk: '123' }), queryParams: queryParams$ },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminEditComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  it('should create', async () => {
    await setup('b');
    expect(component).toBeTruthy();
  });

  describe('密碼欄位', () => {
    it('新增時密碼為必填', async () => {
      await setup('a');
      const pwd = component.form.controls.pwd;

      pwd.setValue(null);
      expect(pwd.hasError('required')).toBe(true);

      pwd.setValue('abc12345');
      expect(pwd.valid).toBe(true);
    });

    it('密碼少於 8 個字時顯示提示並擋下，中文一個字算一個字', async () => {
      await setup('a');
      const pwd = component.form.controls.pwd;

      pwd.setValue('abc1234');
      expect(pwd.errors?.['server']).toBe('密碼至少 8 個字');

      pwd.setValue('八個中文字的密碼');
      expect(pwd.valid).toBe(true);
    });

    it('編輯時密碼留空也可以，表示不修改', async () => {
      await setup('m');
      const pwd = component.form.controls.pwd;

      pwd.setValue(null);

      expect(pwd.valid).toBe(true);
    });

    it('全是空白的密碼不通過驗證，新增與編輯都一樣', async () => {
      await setup('a');
      const pwd = component.form.controls.pwd;

      pwd.setValue('   ');
      expect(pwd.hasError('blank')).toBe(true);

      queryParams$.next({ mode: 'm' });
      fixture.detectChanges();
      pwd.setValue('   ');
      expect(pwd.hasError('blank')).toBe(true);

      pwd.setValue(' a b c d ');
      expect(pwd.valid).toBe(true);
    });

    it('從新增切到編輯後，密碼不再必填', async () => {
      await setup('a');
      const pwd = component.form.controls.pwd;
      pwd.setValue(null);
      expect(pwd.hasError('required')).toBe(true);

      queryParams$.next({ mode: 'm' });
      fixture.detectChanges();

      expect(pwd.valid).toBe(true);
    });

    it('從編輯切到新增後，密碼變成必填', async () => {
      await setup('m');
      const pwd = component.form.controls.pwd;
      expect(pwd.valid).toBe(true);

      queryParams$.next({ mode: 'a' });
      fixture.detectChanges();

      expect(pwd.hasError('required')).toBe(true);
    });

    it('載入資料後密碼欄維持空白，不顯示任何密碼資訊', async () => {
      await setup('m');
      component.form.controls.pwd.setValue('typed');

      component['setFormData']({ pk: '123', name: '店長', account: 'boss', status: 'ACTIVE', ver: 0 } as AdminEntity);

      expect(component.form.controls.pwd.value).toBeNull();
      expect(component.form.controls.account.value).toBe('boss');
    });

    it('預設以圓點遮蔽，按顯示按鈕才看到明文，再按一次又遮蔽', async () => {
      await setup('a');
      const input = (fixture.nativeElement as HTMLElement).querySelector('input.pwd-input') as HTMLInputElement;
      const toggle = (fixture.nativeElement as HTMLElement).querySelector('button.pwd-toggle') as HTMLButtonElement;
      expect(input.type).toBe('password');

      toggle.click();
      fixture.detectChanges();
      expect(input.type).toBe('text');

      toggle.click();
      fixture.detectChanges();
      expect(input.type).toBe('password');
    });

    it('載入資料後顯示狀態改回遮蔽，不把明文狀態帶到下一筆', async () => {
      await setup('m');
      component.hidePassword.set(false);

      component['setFormData']({ pk: '123', name: '店長', account: 'boss', status: 'ACTIVE', ver: 0 } as AdminEntity);

      expect(component.hidePassword()).toBe(true);
    });

    it('檢視模式下顯示密碼按鈕停用，新增與編輯模式可按', async () => {
      await setup('b');
      const toggle = (fixture.nativeElement as HTMLElement).querySelector('button.pwd-toggle') as HTMLButtonElement;
      expect(toggle.disabled).toBe(true);

      queryParams$.next({ mode: 'm' });
      fixture.detectChanges();
      expect(toggle.disabled).toBe(false);

      queryParams$.next({ mode: 'a' });
      fixture.detectChanges();
      expect(toggle.disabled).toBe(false);
    });

    it('只有編輯模式才顯示「不修改請留空」的提示', async () => {
      await setup('m');
      const input = (fixture.nativeElement as HTMLElement).querySelector('input.pwd-input') as HTMLInputElement;

      expect(input.placeholder).toBe('不修改請留空');
    });
  });

  describe('狀態與密碼長度', () => {
    it('狀態由停用／啟用按鈕切換，編輯頁不再有狀態單選按鈕', async () => {
      await setup('b');

      expect((fixture.nativeElement as HTMLElement).querySelector('app-input-radio')).toBeNull();
      expect(component['statusSubject']).toBe('此管理員');
    });

    it('載入資料後依狀態更新 isActive', async () => {
      await setup('b');

      component['setFormData']({ pk: '123', name: '店長', account: 'boss', status: 'INACTIVE', ver: 0 } as AdminEntity);
      expect(component.isActive()).toBe(false);

      component['setFormData']({ pk: '123', name: '店長', account: 'boss', status: 'ACTIVE', ver: 0 } as AdminEntity);
      expect(component.isActive()).toBe(true);
    });

    it('密碼超過 72 位元組時，欄位帶錯誤訊息且表單不通過', async () => {
      await setup('a');
      const pwd = component.form.controls.pwd;

      pwd.setValue('a'.repeat(73));

      expect(pwd.invalid).toBe(true);
      expect(String(pwd.errors?.['server'])).toContain('密碼過長');
    });

    it('密碼超過 72 位元組時擋下存檔，不送出請求', async () => {
      await setup('a');
      const confirm = jest.spyOn(component, 'showConfirm').mockReturnValue({} as never);
      component.form.patchValue({ name: '店長', account: 'boss', status: 'ACTIVE', pwd: 'a'.repeat(73) });

      component.onSave();

      expect(confirm).toHaveBeenCalledWith('尚有欄位未填寫或格式不正確', false);
      expect(mockApiService.post).not.toHaveBeenCalled();
    });

    it('剛好 72 位元組可以，中文一個字算 3 位元組', async () => {
      await setup('a');
      const pwd = component.form.controls.pwd;

      pwd.setValue('a'.repeat(72));
      expect(pwd.valid).toBe(true);

      pwd.setValue('密'.repeat(24));
      expect(pwd.valid).toBe(true);

      pwd.setValue('密'.repeat(25));
      expect(pwd.invalid).toBe(true);
    });
  });

  describe('名稱與帳號長度上限（admin.md D-2）', () => {
    it.each([
      ['name', 20],
      ['account', 32],
    ] as const)('%s 輸入框限制最多 %i 個字，超過時表單不通過', async (field, max) => {
      await setup('a');
      const input: HTMLInputElement = fixture.nativeElement.querySelector(`input[formcontrolname="${field}"]`);
      const control = component.form.controls[field];

      expect(input.maxLength).toBe(max);
      control.setValue('a'.repeat(max));
      expect(control.hasError('maxlength')).toBe(false);
      control.setValue('a'.repeat(max + 1));
      expect(control.hasError('maxlength')).toBe(true);
    });
  });

  describe('帳號不可包含空白', () => {
    it.each([' boss', 'boss ', 'bo ss'])('帳號「%s」含空白，欄位帶錯誤訊息且表單不通過', async (value) => {
      await setup('a');
      const control = component.form.controls.account;

      control.setValue(value);

      expect(control.errors?.['server']).toBe('帳號不可包含空白');
      expect(component.form.valid).toBe(false);
    });

    it('不含空白的帳號通過', async () => {
      await setup('a');
      const control = component.form.controls.account;

      control.setValue('boss');

      expect(control.errors).toBeNull();
    });

    it('含空白時擋下存檔，不送出請求', async () => {
      await setup('a');
      const confirm = jest.spyOn(component, 'showConfirm').mockReturnValue({} as never);
      component.form.patchValue({ name: '店長', account: 'bo ss', status: 'ACTIVE', pwd: 'secret' });

      component.onSave();

      expect(confirm).toHaveBeenCalledWith('尚有欄位未填寫或格式不正確', false);
      expect(mockApiService.post).not.toHaveBeenCalled();
    });
  });

  describe('存檔確認框的訊息', () => {
    const DEFAULT_MESSAGE = '確定要儲存變更嗎？';
    const SELF_PASSWORD_MESSAGE = '修改自己的密碼後，需要重新登入。確定要儲存變更嗎？';

    const loadRecord = (account: string, pk = '123') =>
      component['setFormData']({ pk, name: '店長', account, status: 'ACTIVE', ver: 0 } as AdminEntity);

    const message = () => firstValueFrom(component['saveConfirmMessage']());

    it('編輯自己的帳號並輸入新密碼時，提醒需要重新登入', async () => {
      await setup('m');
      TestBed.inject(LoginService).userInfo.set({ account: 'boss', name: '店長', loginTime: '', pk: '123' });
      loadRecord('boss');
      component.form.controls.pwd.setValue('new-pass');

      expect(await message()).toBe(SELF_PASSWORD_MESSAGE);
    });

    it('編輯自己的帳號但沒改密碼時，維持一般訊息', async () => {
      await setup('m');
      TestBed.inject(LoginService).userInfo.set({ account: 'boss', name: '店長', loginTime: '', pk: '123' });
      loadRecord('boss');
      component.form.controls.pwd.setValue('   ');

      expect(await message()).toBe(DEFAULT_MESSAGE);
    });

    it('自己改過帳號名稱後（登入資訊仍是舊帳號），以 pk 認出是自己，仍提醒需要重新登入', async () => {
      await setup('m');
      TestBed.inject(LoginService).userInfo.set({ account: 'boss', name: '店長', loginTime: '', pk: '123' });
      loadRecord('owner', '123');
      component.form.controls.pwd.setValue('new-pass');

      expect(await message()).toBe(SELF_PASSWORD_MESSAGE);
    });

    it('帳號名稱相同但 pk 不同，不視為自己', async () => {
      await setup('m');
      TestBed.inject(LoginService).userInfo.set({ account: 'boss', name: '店長', loginTime: '', pk: '999' });
      loadRecord('boss', '123');
      component.form.controls.pwd.setValue('new-pass');

      expect(await message()).toBe(DEFAULT_MESSAGE);
    });

    it('登入資訊沒有 pk（舊版後端）時不提醒，也不報錯', async () => {
      await setup('m');
      TestBed.inject(LoginService).userInfo.set({ account: 'boss', name: '店長', loginTime: '' });
      loadRecord('boss');
      component.form.controls.pwd.setValue('new-pass');

      expect(await message()).toBe(DEFAULT_MESSAGE);
    });

    it('編輯別人的帳號並輸入新密碼，維持一般訊息', async () => {
      await setup('m');
      TestBed.inject(LoginService).userInfo.set({ account: 'admin', name: '系統管理員', loginTime: '', pk: '999' });
      loadRecord('boss');
      component.form.controls.pwd.setValue('new-pass');

      expect(await message()).toBe(DEFAULT_MESSAGE);
    });

    it('新增模式維持一般訊息，即使帳號與登入者相同', async () => {
      await setup('a');
      TestBed.inject(LoginService).userInfo.set({ account: 'boss', name: '店長', loginTime: '', pk: '123' });
      loadRecord('boss');
      component.form.controls.pwd.setValue('new-pass');

      expect(await message()).toBe(DEFAULT_MESSAGE);
    });

    it('表單上改了帳號欄位但尚未存檔，仍以載入時的帳號判斷', async () => {
      await setup('m');
      TestBed.inject(LoginService).userInfo.set({ account: 'boss', name: '店長', loginTime: '', pk: '123' });
      loadRecord('boss');
      component.form.controls.account.setValue('someone_else');
      component.form.controls.pwd.setValue('new-pass');

      expect(await message()).toBe(SELF_PASSWORD_MESSAGE);
    });
  });
});
