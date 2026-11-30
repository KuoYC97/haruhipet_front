import { Injectable, Provider } from '@angular/core';
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import { MatDatepickerIntl } from '@angular/material/datepicker';
import { Translation } from 'primeng/api';
import { APP_DATE_FORMATS, AppDateAdapter } from './app-date-adapter';

const MONTH_NAMES = Array.from({ length: 12 }, (_, i) => `${i + 1}月`);
const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

/** PrimeNG 日期、時間元件的繁中字串；未列出的 key 沿用 PrimeNG 預設值 */
export const PRIMENG_ZH_TW: Translation = {
  dayNames: WEEKDAYS.map((day) => `星期${day}`),
  dayNamesShort: WEEKDAYS.map((day) => `週${day}`),
  dayNamesMin: WEEKDAYS,
  monthNames: MONTH_NAMES,
  monthNamesShort: MONTH_NAMES,
  dateFormat: 'yy-mm-dd',
  firstDayOfWeek: 0,
  today: '今天',
  clear: '清除',
  weekHeader: '週',
  chooseDate: '選擇日期',
  chooseMonth: '選擇月份',
  chooseYear: '選擇年份',
  prevMonth: '上個月',
  nextMonth: '下個月',
  prevYear: '上一年',
  nextYear: '下一年',
  prevDecade: '上一個十年',
  nextDecade: '下一個十年',
  prevHour: '上一小時',
  nextHour: '下一小時',
  prevMinute: '上一分鐘',
  nextMinute: '下一分鐘',
  prevSecond: '上一秒',
  nextSecond: '下一秒',
  am: '上午',
  pm: '下午',
};

/** Angular Material 日曆的按鈕與讀屏文字 */
@Injectable()
export class ZhTwDatepickerIntl extends MatDatepickerIntl {
  override calendarLabel = '日曆';
  override openCalendarLabel = '開啟日曆';
  override closeCalendarLabel = '關閉日曆';
  override prevMonthLabel = '上個月';
  override nextMonthLabel = '下個月';
  override prevYearLabel = '上一年';
  override nextYearLabel = '下一年';
  override prevMultiYearLabel = '前 24 年';
  override nextMultiYearLabel = '後 24 年';
  override switchToMonthViewLabel = '選擇日期';
  override switchToMultiYearViewLabel = '選擇年月';

  override formatYearRangeLabel(start: string, end: string): string {
    return `${start}至${end}`;
  }
}

/**
 * Angular Material 日期元件的繁中設定。
 * 使用端只匯入 datepicker 的 standalone directive：匯入 `MatDatepickerModule` 會另建一份英文的 `MatDatepickerIntl`。
 */
export function provideAppDateLocale(): Provider[] {
  return [
    { provide: MAT_DATE_LOCALE, useValue: 'zh-TW' },
    { provide: DateAdapter, useClass: AppDateAdapter },
    { provide: MAT_DATE_FORMATS, useValue: APP_DATE_FORMATS },
    { provide: MatDatepickerIntl, useClass: ZhTwDatepickerIntl },
  ];
}
