import { AbstractControl, FormBuilder, ValidationErrors, Validators } from '@angular/forms';

export type MenuStatus = 'ACTIVE' | 'INACTIVE';

export interface MenuEntity {
  pk?: string;
  nodeId: string;
  label: string;
  parentId?: string | null;
  path?: string | null;
  icon: string;
  type?: string | null;
  seq: number;
  status: MenuStatus;
  ver?: number;
}

/**
 * 節點代碼只允許小寫英文、數字、底線：借用 `server` 錯誤鍵，欄位下方以紅字顯示原因並擋下存檔，與後端訊息一致。
 * 未輸入的值不在此檢查，由 required 決定。
 */
export function nodeIdFormat(control: AbstractControl): ValidationErrors | null {
  const value: unknown = control.value;
  return typeof value === 'string' && value.length > 0 && !/^[a-z0-9_]+$/.test(value)
    ? { server: '節點代碼只允許小寫英文、數字、底線' }
    : null;
}

export function menuFormGroup(fb: FormBuilder) {
  return fb.group({
    pk: [null as string | null],
    nodeId: [null as string | null, [Validators.required, Validators.maxLength(32), nodeIdFormat]],
    label: [null as string | null, [Validators.required, Validators.maxLength(24)]],
    parentId: [null as string | null],
    path: [null as string | null],
    icon: [null as string | null, Validators.required],
    type: [null as string | null],
    seq: [null, Validators.required],
    status: [null as MenuStatus | null, Validators.required],
    ver: [null],
  });
}
