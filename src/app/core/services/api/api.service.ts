import { inject, Injectable } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { MatSnackBar } from '@angular/material/snack-bar';
import { environment } from '../../../../environments/environment';
import { HttpClient, HttpErrorResponse, HttpHeaders, HttpParams } from '@angular/common/http';
import { CombinedGraphQLErrors, UnconventionalError } from '@apollo/client/errors';

type HttpParamsLike = HttpParams | Record<string, string | number | boolean | readonly (string | number | boolean)[]>;

export interface ApiOptions {
  headers?: HttpHeaders | Record<string, string | string[]>;
  params?: HttpParamsLike;
  responseType?: 'json';
  /** 失敗時不跳 snackBar（錯誤照常拋出），供失敗屬正常情況的請求使用，如確認登入狀態 */
  silent?: boolean;
}

/**
 * 封裝 HttpClient，統一帶 `withCredentials: true`（JWT + HttpOnly Cookie），
 * 並統一攔截錯誤以 MatSnackBar 提示使用者。
 */
@Injectable({
  providedIn: 'root',
})
export class ApiService {
  private http = inject(HttpClient);
  private snackBar = inject(MatSnackBar);
  private readonly baseUrl = environment.apiUrl;

  get<T>(path: string, options: ApiOptions = {}): Observable<T> {
    return this.request<T>('GET', path, undefined, options);
  }

  post<T>(path: string, body: unknown, options: ApiOptions = {}): Observable<T> {
    return this.request<T>('POST', path, body, options);
  }

  put<T>(path: string, body: unknown, options: ApiOptions = {}): Observable<T> {
    return this.request<T>('PUT', path, body, options);
  }

  delete<T>(path: string, options: ApiOptions = {}): Observable<T> {
    return this.request<T>('DELETE', path, undefined, options);
  }

  patch<T>(path: string, body: unknown, options: ApiOptions = {}): Observable<T> {
    return this.request<T>('PATCH', path, body, options);
  }

  /** 純文字回應專用。HttpClient 的 overload 綁定 responseType 與回傳型別，泛型 request<T>() 無法傳 'text'。 */
  postText(path: string, body: unknown, options: Pick<ApiOptions, 'silent'> = {}): Observable<string> {
    return this.withErrorHandling(
      this.http.post(this.url(path), body, { withCredentials: true, responseType: 'text' }),
      options.silent,
    );
  }

  /** JSON 請求的共用流程：帶 `withCredentials`、`silent` 不送進 HttpClient、接上錯誤處理 */
  private request<T>(method: string, path: string, body: unknown, options: ApiOptions): Observable<T> {
    const { silent, ...httpOptions } = options;
    return this.withErrorHandling(
      this.http.request<T>(method, this.url(path), { body, withCredentials: true, ...httpOptions }),
      silent,
    );
  }

  /**
   * GraphQL 錯誤提示（`apollo.config.ts` 的 ErrorLink 呼叫），規則同 REST：
   * - `errors[]`（HTTP 200）：顯示第一筆的 `extensions.detail`，讀不到依 `extensions.status` 用固定文案。
   * - HTTP 錯誤（401 等，`auth.interceptor.ts` 已處理登出）：同 REST 的 `detail`／status 文案。
   */
  notifyGraphQlError(error: unknown): void {
    this.showMessage(this.graphQlMessage(error));
    console.warn('GraphQL Error: ', error);
  }

  private graphQlMessage(error: unknown): string {
    if (CombinedGraphQLErrors.is(error)) {
      const extensions = error.errors[0]?.extensions;
      const status = typeof extensions?.['status'] === 'number' ? extensions['status'] : 500;
      return this.backendMessage(extensions, 'detail') ?? this.errorMessage(status);
    }
    // apollo-angular 的 HttpLink 以 HttpErrorResponse 回報 HTTP 錯誤；它不是 Error，Apollo 會包成 UnconventionalError
    const http = error instanceof HttpErrorResponse ? error : UnconventionalError.is(error) ? error.cause : null;
    if (http instanceof HttpErrorResponse) return this.resolveMessage(http);
    return this.errorMessage(0);
  }

  private showMessage(message: string): void {
    this.snackBar.open(message, '關閉', {
      duration: 5000,
      verticalPosition: 'top',
    });
  }

  private withErrorHandling<T>(request$: Observable<T>, silent = false): Observable<T> {
    return request$.pipe(catchError((err) => this.handleError(err, silent)));
  }

  private url(path: string): string {
    return `${this.baseUrl}/${path}`;
  }

  private handleError(err: HttpErrorResponse, silent = false) {
    if (!silent) {
      this.showMessage(this.resolveMessage(err));
    }
    console.warn('API Error: ', err);
    return throwError(() => err);
  }

  /**
   * 優先顯示後端 Problem Details 的 `detail`（所有 status 皆同），讀不到才依 status 用固定文案。
   */
  private resolveMessage(err: HttpErrorResponse): string {
    const body = this.parseBody(err.error);
    return this.backendMessage(body, 'detail') ?? this.errorMessage(err.status);
  }

  /** `postText()`（responseType text）的錯誤 body 是未解析的 JSON 字串 */
  private parseBody(body: unknown): unknown {
    if (typeof body !== 'string') return body;
    try {
      return JSON.parse(body);
    } catch {
      return null;
    }
  }

  private backendMessage(body: unknown, key: string): string | null {
    if (!body || typeof body !== 'object') return null;
    const message = (body as Record<string, unknown>)[key];
    return typeof message === 'string' && message.trim() ? message : null;
  }

  private errorMessage(status: number): string {
    if (status === 0) return '無法連線至伺服器，請檢查網路狀態';
    if (status === 401) return '登入已逾期，請重新登入';
    if (status === 403) return '沒有操作權限';
    if (status === 404) return '找不到資料或服務位置';
    if (status === 409) return '這筆資料已被其他人修改，請重新載入後再試';
    if (status >= 500) return '伺服器發生錯誤，請聯絡系統管理員';
    if (status >= 400) return '請求內容有誤，請確認輸入資料';
    return '操作失敗，請稍後再試';
  }
}
