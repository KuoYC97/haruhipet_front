/**
 * 全域 HTTP 攔截器
 *
 * 職責：
 * 1. 認證策略說明 — JWT HttpOnly Cookie（withCredentials: true）
 *    瀏覽器在每次請求時由後端 Set-Cookie 自動攜帶，無需前端注入 Header。
 *
 * 2. 401 Unauthorized 全域處理
 *    當後端 Cookie / Session 失效時，統一執行登出流程：
 *    清除分頁狀態 → 重設使用者資訊 → 重導向至 /login。
 *
 * ⚠️ 循環依賴說明：
 *    authInterceptor → LoginService → ApiService → HttpClient → authInterceptor
 *    Angular 的 singleton DI 已安全處理此鏈路：服務在首次請求前即完成實例化，
 *    inject() 取得的是現有實例而非觸發重新初始化。
 *    LoginService.clearSession() 只操作 Signal 與 Router，不發出新 HTTP 請求，
 *    不會再次觸發攔截器。
 */

import { inject } from '@angular/core';
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';
import { LoginService } from './core/services/login/login.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const loginService = inject(LoginService);

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status === 401) {
        loginService.clearSession();
      }
      return throwError(() => err);
    }),
  );
};
