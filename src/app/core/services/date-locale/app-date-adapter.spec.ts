import { TestBed } from '@angular/core/testing';
import { DateAdapter, MAT_DATE_FORMATS, MatDateFormats } from '@angular/material/core';
import { MatDatepickerIntl } from '@angular/material/datepicker';
import { provideAppDateLocale } from './date-locale';

describe('AppDateAdapter', () => {
  let adapter: DateAdapter<Date>;
  let formats: MatDateFormats;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideAppDateLocale()] });
    adapter = TestBed.inject<DateAdapter<Date>>(DateAdapter);
    formats = TestBed.inject(MAT_DATE_FORMATS);
  });

  it('輸入框日期顯示為 yyyy-MM-dd', () => {
    expect(adapter.format(new Date(1985, 5, 12), formats.display.dateInput)).toBe('1985-06-12');
  });

  it('月曆日期格只顯示數字', () => {
    const names = adapter.getDateNames();
    expect(names).toHaveLength(31);
    expect(names[0]).toBe('1');
    expect(names[30]).toBe('31');
  });

  it('月曆標題使用繁中', () => {
    expect(adapter.format(new Date(2026, 10, 1), formats.display.monthYearLabel)).toBe('2026年11月');
  });

  it('無效日期丟出錯誤', () => {
    expect(() => adapter.format(new Date(NaN), formats.display.dateInput)).toThrow();
  });

  it('日曆按鈕文字為繁中', () => {
    expect(TestBed.inject(MatDatepickerIntl).openCalendarLabel).toBe('開啟日曆');
  });
});
