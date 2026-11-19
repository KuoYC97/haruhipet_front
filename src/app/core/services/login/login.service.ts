import { inject, Injectable, signal } from '@angular/core';
import { ApiService } from '../api/api.service';
import { Observable, of } from 'rxjs';
import { map, catchError, tap } from 'rxjs/operators';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { TabService } from '../tab/tab.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslateService } from '@ngx-translate/core';

interface AuthUserData {
  account: string;
  name: string;
  loginDate: string;
  /** 登入者的 admin pk，不隨帳號改名而變；舊版後端沒有此欄位 */
  pk?: string;
}

interface LoginResponse {
  data: AuthUserData;
}

/** 未登入時後端回 401（由 `getInfo()` 的錯誤分支處理），所以只要有 `data` 就是已登入 */
interface InfoResponse {
  data?: AuthUserData;
}

export interface UserInfo {
  account: string;
  name: string;
  loginTime: string;
  pk?: string;
}

/**
 * 全域身分驗證與登入管理服務 (LoginService)
 *
 * 負責處理使用者登入、登出，並全域管理登入狀態 (Signal: `authStatus`) 與使用者資訊 (Signal: `userInfo`)。
 * 同時處理驗證失效時的全域清除動作 (`clearSession()`)，連帶清空 TabService 並導向登入頁。
 *
 * @example
 * ```typescript
 * import { Component, inject } from '@angular/core';
 * import { LoginService } from '@core/services/login/login.service';
 *
 * @Component({ ... })
 * export class HeaderComponent {
 *   loginService = inject(LoginService);
 *
 *   // 在範本中直接綁定 Signal：
 *   // <span *ngIf="loginService.userInfo() as user">歡迎，{{ user.name }}</span>
 *
 *   onLogout() {
 *     this.loginService.logout();
 *   }
 * }
 * ```
 */
@Injectable({
  providedIn: 'root',
})
export class LoginService {
  private apiService = inject(ApiService);
  private router = inject(Router);
  private tabService = inject(TabService);
  private snackBar = inject(MatSnackBar);
  private translate = inject(TranslateService);

  /**
   * 認證狀態：
   *   null  — 尚未向後端確認（初始值）
   *   true  — 已驗證登入
   *   false — 未登入或已登出
   */
  private authStatus = signal<boolean | null>(null);
  readonly userInfo = signal<UserInfo | null>(null);

  login(data: { account: string; password: string }): Observable<LoginResponse> {
    return this.apiService.post<LoginResponse>('login', data).pipe(
      tap((res) => {
        if (res?.data) {
          this.setCurrentUser(res.data);
          this.authStatus.set(true);
        }
      }),
    );
  }

  logout(): void {
    this.apiService.get<void>('login/logout').subscribe({
      next: () => {
        this.clearSession();
        this.snackBar.open(this.translate.instant('user-menu.logout_success'), undefined, {
          duration: 3000,
          verticalPosition: 'top',
        });
      },
      error: () => this.clearSession(),
    });
  }

  /** 取得登入資訊 / 確認登入狀態 */
  getInfo(): Observable<boolean> {
    if (this.authStatus() === true) return of(true);

    return this.apiService.get<InfoResponse>('login/api/info', { silent: true }).pipe(
      map((res) => {
        if (res?.data) {
          this.setCurrentUser(res.data);
          this.authStatus.set(true);
          return true;
        }
        this.clearSession();
        return false;
      }),
      // 只有 401 代表未登入；連線失敗、500 等不清分頁，後端恢復重新登入後分頁仍在
      catchError((err: HttpErrorResponse) => {
        if (err.status === 401) this.clearSession();
        return of(false);
      }),
    );
  }

  /**
   * 清除所有本地認證狀態並重導向至登入頁。
   * 僅操作 Signal 與 Router，不發出 HTTP 請求。
   *
   * 呼叫時機：
   * - 主動登出（logout）
   * - 後端回傳 401（authInterceptor 全域攔截）
   * - getInfo() 確認 Session 已失效
   */
  clearSession(): void {
    this.authStatus.set(false);
    this.tabService.clearTabs();
    this.userInfo.set(null);
    this.router.navigate(['/login']);
  }

  private setCurrentUser(data: AuthUserData): void {
    this.userInfo.set({
      account: data.account,
      name: data.name,
      loginTime: data.loginDate,
      pk: data.pk,
    });
  }
}
