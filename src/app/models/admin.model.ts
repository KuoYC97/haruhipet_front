import { AbstractControl, FormBuilder, ValidationErrors, Validators } from '@angular/forms';

export type AdminStatus = 'ACTIVE' | 'INACTIVE';

export interface AdminEntity {
  pk?: string;
  name: string;
  status: AdminStatus;
  account: string;
  /** 只送不收：後端不回傳密碼；新增必填，編輯留空表示不修改 */
  pwd?: string;
  ver?: number;
}

/**
 * 密碼有輸入就不可全是空白：後端把全空白視為「沒填」，編輯時會沿用舊密碼，
 * 前端放行的話使用者會以為密碼已改成空白。未輸入（null／空字串）不在此檢查，由 required 決定。
 */
export function passwordNotBlank(control: AbstractControl): ValidationErrors | null {
  const value: unknown = control.value;
  return typeof value === 'string' && value.length > 0 && value.trim().length === 0 ? { blank: true } : null;
}

/** 後端用 BCrypt 雜湊密碼，只處理前 72 位元組（UTF-8），超過會被拒絕；中文一個字 3 位元組 */
export const PASSWORD_MAX_BYTES = 72;

/**
 * 密碼超過 72 位元組：借用 `server` 錯誤鍵，欄位下方即以紅字顯示訊息，且 EditSuper 會以此擋下存檔。
 * 未輸入的值不在此檢查。
 */
export function passwordMaxBytes(control: AbstractControl): ValidationErrors | null {
  const value: unknown = control.value;
  if (typeof value !== 'string' || new TextEncoder().encode(value).length <= PASSWORD_MAX_BYTES) return null;
  return { server: `密碼過長，上限 ${PASSWORD_MAX_BYTES} 位元組（約 ${PASSWORD_MAX_BYTES / 3} 個中文字）` };
}

/** 密碼最少字數，與後端 `AdminSvc` 一致；只在新增或修改密碼時檢查 */
export const PASSWORD_MIN_LENGTH = 8;

/**
 * 密碼不足 8 個字（中英文都算一個字）：借用 `server` 錯誤鍵，欄位下方即以紅字顯示訊息，且 EditSuper 會以此擋下存檔。
 * 未輸入的值不在此檢查（編輯時留空表示不修改）。
 */
export function passwordMinLength(control: AbstractControl): ValidationErrors | null {
  const value: unknown = control.value;
  if (typeof value !== 'string' || value.length === 0 || [...value].length >= PASSWORD_MIN_LENGTH) return null;
  return { server: `密碼至少 ${PASSWORD_MIN_LENGTH} 個字` };
}

/**
 * 帳號不可含任何空白（頭、尾、中間）：借用 `server` 錯誤鍵，欄位下方以紅字顯示並擋下存檔，與後端訊息一致。
 * 未輸入的值不在此檢查，由 required 決定。
 */
export function accountNoWhitespace(control: AbstractControl): ValidationErrors | null {
  const value: unknown = control.value;
  return typeof value === 'string' && /\s/.test(value) ? { server: '帳號不可包含空白' } : null;
}

export function adminFormGroup(fb: FormBuilder) {
  return fb.group({
    pk: [null as string | null],
    name: [null as string | null, Validators.required],
    status: [null as AdminStatus | null, Validators.required],
    account: [null as string | null, [Validators.required, accountNoWhitespace]],
    pwd: [null as string | null, [passwordNotBlank, passwordMinLength, passwordMaxBytes]],
    ver: [null as number | null],
  });
}
