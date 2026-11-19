import { TestBed } from '@angular/core/testing';
import { LoginService } from './login.service';
import { ApiService } from '../api/api.service';
import { Router } from '@angular/router';
import { TabService } from '../tab/tab.service';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslateService } from '@ngx-translate/core';

describe('LoginService', () => {
  let service: LoginService;
  let mockApiService: { post: jest.Mock; get: jest.Mock };
  let mockRouter: { navigate: jest.Mock };
  let mockTabService: { clearTabs: jest.Mock };
  let mockSnackBar: { open: jest.Mock };
  let mockTranslate: { instant: jest.Mock };

  beforeEach(() => {
    mockApiService = {
      post: jest.fn(),
      get: jest.fn(),
    };

    mockRouter = {
      navigate: jest.fn(),
    };

    mockTabService = {
      clearTabs: jest.fn(),
    };

    mockSnackBar = {
      open: jest.fn(),
    };

    mockTranslate = {
      instant: jest.fn((key: string) => key),
    };

    TestBed.configureTestingModule({
      providers: [
        LoginService,
        { provide: ApiService, useValue: mockApiService },
        { provide: Router, useValue: mockRouter },
        { provide: TabService, useValue: mockTabService },
        { provide: MatSnackBar, useValue: mockSnackBar },
        { provide: TranslateService, useValue: mockTranslate },
      ],
    });
    service = TestBed.inject(LoginService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('應該成功建立服務，且預設 authStatus 與 userInfo 為 null', () => {
    expect(service).toBeTruthy();
    expect(service['authStatus']()).toBeNull();
    expect(service.userInfo()).toBeNull();
  });

  describe('login()', () => {
    it('登入成功應設定 authStatus 為 true，並更新 userInfo', (done) => {
      const mockResponse = {
        data: { account: 'testAcc', name: 'Tester', loginDate: '2023-10-10', pk: 'ad1' },
      };
      mockApiService.post.mockReturnValue(of(mockResponse));

      service.login({ account: 'testAcc', password: 'pwd' }).subscribe(() => {
        expect(service['authStatus']()).toBe(true);
        expect(service.userInfo()).toEqual({
          account: 'testAcc',
          name: 'Tester',
          loginTime: '2023-10-10',
          pk: 'ad1',
        });
        done();
      });
    });

    it('登入失敗或回傳無 data 時不應設定為已登入', (done) => {
      mockApiService.post.mockReturnValue(of({})); // 沒有 data

      service.login({ account: 'test', password: 'pwd' }).subscribe(() => {
        expect(service['authStatus']()).toBeNull();
        expect(service.userInfo()).toBeNull();
        done();
      });
    });
  });

  describe('logout()', () => {
    it('登出成功時應呼叫 clearSession', () => {
      mockApiService.get.mockReturnValue(of(null));
      const spyClear = jest.spyOn(service, 'clearSession');

      service.logout();

      expect(mockApiService.get).toHaveBeenCalledWith('login/logout');
      expect(spyClear).toHaveBeenCalled();
    });

    it('登出成功時應跳出「已登出」提示', () => {
      mockApiService.get.mockReturnValue(of(null));

      service.logout();

      expect(mockTranslate.instant).toHaveBeenCalledWith('user-menu.logout_success');
      expect(mockSnackBar.open).toHaveBeenCalledWith(
        'user-menu.logout_success',
        undefined,
        expect.objectContaining({ duration: 3000 }),
      );
    });

    it('登出發生錯誤時不跳「已登出」提示', () => {
      mockApiService.get.mockReturnValue(throwError(() => new Error('Net Error')));

      service.logout();

      expect(mockSnackBar.open).not.toHaveBeenCalled();
    });

    it('登出發生錯誤時也應強制呼叫 clearSession', () => {
      mockApiService.get.mockReturnValue(throwError(() => new Error('Net Error')));
      const spyClear = jest.spyOn(service, 'clearSession');

      service.logout();

      expect(spyClear).toHaveBeenCalled();
    });
  });

  describe('getInfo()', () => {
    it('當 authStatus 已經是 true 時，應直接返回 true 不發送 API', (done) => {
      service['authStatus'].set(true);
      service.getInfo().subscribe((result) => {
        expect(result).toBe(true);
        expect(mockApiService.get).not.toHaveBeenCalled();
        done();
      });
    });

    it('確認登入狀態的請求不跳錯誤提示（未登入時開登入頁是正常情況）', () => {
      mockApiService.get.mockReturnValue(of({}));

      service.getInfo().subscribe();

      expect(mockApiService.get).toHaveBeenCalledWith('login/api/info', { silent: true });
    });

    it('向後端要狀態成功（回應帶 data）應更新狀態並返回 true', (done) => {
      const mockRes = { data: { account: 'a', name: 'n', loginDate: 'd' } };
      mockApiService.get.mockReturnValue(of(mockRes));

      service.getInfo().subscribe((result) => {
        expect(result).toBe(true);
        expect(service['authStatus']()).toBe(true);
        expect(service.userInfo()?.name).toBe('n');
        done();
      });
    });

    it('回應沒有 data 時應呼叫 clearSession 並返回 false', (done) => {
      mockApiService.get.mockReturnValue(of({}));
      const spyClear = jest.spyOn(service, 'clearSession');

      service.getInfo().subscribe((result) => {
        expect(result).toBe(false);
        expect(spyClear).toHaveBeenCalled();
        done();
      });
    });

    it('後端回 401 時應呼叫 clearSession 並返回 false', (done) => {
      mockApiService.get.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 401 })));
      const spyClear = jest.spyOn(service, 'clearSession');

      service.getInfo().subscribe((result) => {
        expect(result).toBe(false);
        expect(spyClear).toHaveBeenCalled();
        done();
      });
    });

    it.each([0, 500])('status %i（連線失敗、伺服器錯誤）時不清分頁，只返回 false', (status, done) => {
      mockApiService.get.mockReturnValue(throwError(() => new HttpErrorResponse({ status })));
      const spyClear = jest.spyOn(service, 'clearSession');

      service.getInfo().subscribe((result) => {
        expect(result).toBe(false);
        expect(spyClear).not.toHaveBeenCalled();
        done();
      });
    });
  });

  describe('clearSession()', () => {
    it('應將 authStatus 設為 false，清空 userInfo，清空 Tabs 並導向 /login', () => {
      service['authStatus'].set(true);
      service.userInfo.set({ account: 'a', name: 'n', loginTime: 'd' });

      service.clearSession();

      expect(service['authStatus']()).toBe(false);
      expect(service.userInfo()).toBeNull();
      expect(mockTabService.clearTabs).toHaveBeenCalled();
      expect(mockRouter.navigate).toHaveBeenCalledWith(['/login']);
    });
  });
});
