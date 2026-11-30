import { Injectable } from '@angular/core';
import { MAT_NATIVE_DATE_FORMATS, MatDateFormats, NativeDateAdapter } from '@angular/material/core';
import { toDateString } from '../../../shared/utils/date';

const ISO_DATE_INPUT = 'yyyy-MM-dd';

export const APP_DATE_FORMATS: MatDateFormats = {
  ...MAT_NATIVE_DATE_FORMATS,
  display: { ...MAT_NATIVE_DATE_FORMATS.display, dateInput: ISO_DATE_INPUT },
};

/** 日期輸入框顯示 yyyy-MM-dd；只處理顯示，輸入框改為可打字時需一併覆寫 parse() */
@Injectable()
export class AppDateAdapter extends NativeDateAdapter {
  override format(date: Date, displayFormat: object | string): string {
    if (displayFormat === ISO_DATE_INPUT && this.isValid(date)) return toDateString(date);
    return super.format(date, displayFormat);
  }

  /** 中文 locale 的 Intl 日期名稱帶「日」，月曆格只顯示數字 */
  override getDateNames(): string[] {
    return Array.from({ length: 31 }, (_, i) => String(i + 1));
  }
}
