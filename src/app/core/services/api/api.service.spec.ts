import { TestBed } from '@angular/core/testing';
import { ApiService } from './api.service';
import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { firstValueFrom } from 'rxjs';
import { CombinedGraphQLErrors, UnconventionalError } from '@apollo/client/errors';
import { environment } from '../../../../environments/environment';

describe('ApiService', () => {
  let service: ApiService;
  let httpTestingController: HttpTestingController;
  let mockSnackBar: { open: jest.Mock };
  const baseUrl = environment.apiUrl;

  beforeEach(() => {
    mockSnackBar = {
      open: jest.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        ApiService,
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MatSnackBar, useValue: mockSnackBar },
      ],
    });
    service = TestBed.inject(ApiService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('應該成功建立服務', () => {
    expect(service).toBeTruthy();
  });

  describe('HTTP 方法測試', () => {
    it('get() 應該發送 GET 請求並帶入預設 options (含 withCredentials: true)', () => {
      const testData = { id: 1, name: 'Test' };
      service.get('test/path').subscribe((data) => {
        expect(data).toEqual(testData);
      });

      const req = httpTestingController.expectOne(`${baseUrl}/test/path`);
      expect(req.request.method).toBe('GET');
      expect(req.request.withCredentials).toBe(true);
      req.flush(testData);
    });

    it('post() 應該發送 POST 請求並帶入 payload', () => {
      const payload = { foo: 'bar' };
      const response = { success: true };
      service.post('test/post', payload).subscribe((data) => {
        expect(data).toEqual(response);
      });

      const req = httpTestingController.expectOne(`${baseUrl}/test/post`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(payload);
      expect(req.request.withCredentials).toBe(true);
      req.flush(response);
    });

    it('put() 應該發送 PUT 請求並帶入 payload', () => {
      const payload = { foo: 'baz' };
      const response = { success: true };
      service.put('test/put', payload).subscribe((data) => {
        expect(data).toEqual(response);
      });

      const req = httpTestingController.expectOne(`${baseUrl}/test/put`);
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual(payload);
      expect(req.request.withCredentials).toBe(true);
      req.flush(response);
    });

    it('delete() 應該發送 DELETE 請求', () => {
      const response = { deleted: true };
      service.delete('test/delete').subscribe((data) => {
        expect(data).toEqual(response);
      });

      const req = httpTestingController.expectOne(`${baseUrl}/test/delete`);
      expect(req.request.method).toBe('DELETE');
      expect(req.request.withCredentials).toBe(true);
      req.flush(response);
    });

    it('patch() 應該發送 PATCH 請求並帶入 payload', () => {
      const payload = { patch: 'val' };
      const response = { updated: true };
      service.patch('test/patch', payload).subscribe((data) => {
        expect(data).toEqual(response);
      });

      const req = httpTestingController.expectOne(`${baseUrl}/test/patch`);
      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual(payload);
      expect(req.request.withCredentials).toBe(true);
      req.flush(response);
    });

    it('postText() 應該發送 POST 請求並要求回傳純文字 (responseType: text)', () => {
      const payload = { textRequest: true };
      const responseText = 'OK Text Response';
      service.postText('test/text', payload).subscribe((data) => {
        expect(data).toBe(responseText);
      });

      const req = httpTestingController.expectOne(`${baseUrl}/test/text`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(payload);
      expect(req.request.responseType).toBe('text');
      expect(req.request.withCredentials).toBe(true);
      req.flush(responseText);
    });
  });

  describe('錯誤處理 (Error Handling)', () => {
    it('當 API 發生錯誤時，應呼叫 MatSnackBar 提示並回傳 throwError', (done) => {
      jest.spyOn(console, 'warn').mockImplementation(() => undefined);

      service.get('test/error').subscribe({
        next: () => fail('不應該進入 next'),
        error: (err) => {
          expect(err.status).toBe(500);
          expect(err.statusText).toBe('Internal Server Error');

          expect(mockSnackBar.open).toHaveBeenCalledWith('伺服器發生錯誤，請聯絡系統管理員', '關閉', {
            duration: 5000,
            verticalPosition: 'top',
          });

          expect(console.warn).toHaveBeenCalled();
          done();
        },
      });

      const req = httpTestingController.expectOne(`${baseUrl}/test/error`);
      req.flush('Error Info', { status: 500, statusText: 'Internal Server Error' });
    });

    it.each([
      [0, '無法連線至伺服器，請檢查網路狀態'],
      [401, '登入已逾期，請重新登入'],
      [403, '沒有操作權限'],
      [404, '找不到資料或服務位置'],
      [409, '這筆資料已被其他人修改，請重新載入後再試'],
      [422, '請求內容有誤，請確認輸入資料'],
      [503, '伺服器發生錯誤，請聯絡系統管理員'],
    ])('status %i 應顯示對應訊息，而非一律說成網路問題', async (status, expected) => {
      jest.spyOn(console, 'warn').mockImplementation(() => undefined);

      const settled = firstValueFrom(service.get('test/status')).catch(() => undefined);

      const req = httpTestingController.expectOne(`${baseUrl}/test/status`);
      req.flush('Error Info', { status, statusText: 'Error' });
      await settled;

      expect(mockSnackBar.open).toHaveBeenCalledWith(expected, '關閉', {
        duration: 5000,
        verticalPosition: 'top',
      });
    });

    it.each([400, 401, 404, 409, 500])(
      'status %i 且 body 帶 Problem Details 的 detail 時，應顯示 detail',
      async (status) => {
        jest.spyOn(console, 'warn').mockImplementation(() => undefined);

        const settled = firstValueFrom(service.get('test/status')).catch(() => undefined);

        const req = httpTestingController.expectOne(`${baseUrl}/test/status`);
        req.flush({ status, title: 'Error', detail: '後端給的中文原因' }, { status, statusText: 'Error' });
        await settled;

        expect(mockSnackBar.open).toHaveBeenCalledWith('後端給的中文原因', '關閉', {
          duration: 5000,
          verticalPosition: 'top',
        });
      },
    );

    it('postText()（responseType text）錯誤時 body 是 JSON 字串，仍應解析出 detail 顯示', async () => {
      jest.spyOn(console, 'warn').mockImplementation(() => undefined);

      const settled = firstValueFrom(service.postText('test/delete', 'pk1')).catch(() => undefined);

      const req = httpTestingController.expectOne(`${baseUrl}/test/delete`);
      req.flush(JSON.stringify({ status: 400, title: 'Bad Request', detail: '此資料已被引用，無法刪除' }), {
        status: 400,
        statusText: 'Bad Request',
      });
      await settled;

      expect(mockSnackBar.open).toHaveBeenCalledWith('此資料已被引用，無法刪除', '關閉', {
        duration: 5000,
        verticalPosition: 'top',
      });
    });

    it('postText() 錯誤時 body 是非 JSON 純文字，應 fallback 回固定文案', async () => {
      jest.spyOn(console, 'warn').mockImplementation(() => undefined);

      const settled = firstValueFrom(service.postText('test/delete', 'pk1')).catch(() => undefined);

      const req = httpTestingController.expectOne(`${baseUrl}/test/delete`);
      req.flush('Internal Server Error', { status: 500, statusText: 'Error' });
      await settled;

      expect(mockSnackBar.open).toHaveBeenCalledWith('伺服器發生錯誤，請聯絡系統管理員', '關閉', {
        duration: 5000,
        verticalPosition: 'top',
      });
    });

    it('silent: true 時失敗不跳 snackBar，錯誤照常往下拋，且 silent 不送進 HttpClient', async () => {
      jest.spyOn(console, 'warn').mockImplementation(() => undefined);

      const result = firstValueFrom(service.get('test/silent', { silent: true })).then(
        () => null,
        (err: HttpErrorResponse) => err,
      );

      const req = httpTestingController.expectOne(`${baseUrl}/test/silent`);
      expect(req.request.params.keys()).toEqual([]);
      req.flush({ status: 401, detail: '登入已逾期，請重新登入' }, { status: 401, statusText: 'Unauthorized' });

      expect((await result)?.status).toBe(401);
      expect(mockSnackBar.open).not.toHaveBeenCalled();
    });

    it('postText() 傳 silent: true 時失敗不跳 snackBar，錯誤照常往下拋', async () => {
      jest.spyOn(console, 'warn').mockImplementation(() => undefined);

      const result = firstValueFrom(service.postText('test/delete', 'pk1', { silent: true })).then(
        () => null,
        (err: HttpErrorResponse) => err,
      );

      const req = httpTestingController.expectOne(`${baseUrl}/test/delete`);
      req.flush('Internal Server Error', { status: 500, statusText: 'Error' });

      expect((await result)?.status).toBe(500);
      expect(mockSnackBar.open).not.toHaveBeenCalled();
    });

    it('400 但 body 沒有 detail 也沒有 message 時，應 fallback 回泛用文案', async () => {
      jest.spyOn(console, 'warn').mockImplementation(() => undefined);

      const settled = firstValueFrom(service.get('test/status')).catch(() => undefined);

      const req = httpTestingController.expectOne(`${baseUrl}/test/status`);
      req.flush(null, { status: 400, statusText: 'Bad Request' });
      await settled;

      expect(mockSnackBar.open).toHaveBeenCalledWith('請求內容有誤，請確認輸入資料', '關閉', {
        duration: 5000,
        verticalPosition: 'top',
      });
    });

    it('detail 為空白字串時，應 fallback 回依 status 的固定文案而非顯示空白', async () => {
      jest.spyOn(console, 'warn').mockImplementation(() => undefined);

      const settled = firstValueFrom(service.get('test/status')).catch(() => undefined);

      const req = httpTestingController.expectOne(`${baseUrl}/test/status`);
      req.flush({ status: 500, title: 'Internal Server Error', detail: '  ' }, { status: 500, statusText: 'Error' });
      await settled;

      expect(mockSnackBar.open).toHaveBeenCalledWith('伺服器發生錯誤，請聯絡系統管理員', '關閉', {
        duration: 5000,
        verticalPosition: 'top',
      });
    });
  });

  describe('notifyGraphQlError()', () => {
    const shown = () => mockSnackBar.open.mock.calls[0][0];
    const graphQlErrors = (extensions: Record<string, unknown>) =>
      new CombinedGraphQLErrors({ data: null, errors: [{ message: 'x', extensions }] });

    it('errors[] 有 extensions.detail 時照原文顯示', () => {
      service.notifyGraphQlError(graphQlErrors({ status: 404, detail: '找不到此筆毛孩資料' }));
      expect(shown()).toBe('找不到此筆毛孩資料');
    });

    it('errors[] 沒有 detail 時依 extensions.status 用固定文案', () => {
      service.notifyGraphQlError(graphQlErrors({ status: 400 }));
      expect(shown()).toBe('請求內容有誤，請確認輸入資料');
    });

    it('errors[] 沒有 status（語法錯誤等請求層錯誤）時視為伺服器錯誤', () => {
      service.notifyGraphQlError(graphQlErrors({ classification: 'ValidationError' }));
      expect(shown()).toBe('伺服器發生錯誤，請聯絡系統管理員');
    });

    it('HTTP 錯誤（被 Apollo 包成 UnconventionalError）顯示 Problem Details 的 detail', () => {
      const http = new HttpErrorResponse({ status: 401, error: { status: 401, detail: '登入已逾期，請重新登入' } });
      service.notifyGraphQlError(new UnconventionalError(http));
      expect(shown()).toBe('登入已逾期，請重新登入');
    });

    it('無法辨識的錯誤顯示連線問題文案', () => {
      service.notifyGraphQlError(new Error('boom'));
      expect(shown()).toBe('無法連線至伺服器，請檢查網路狀態');
    });
  });
});
