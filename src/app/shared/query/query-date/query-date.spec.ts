import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, signal } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { QueryDateComponent } from './query-date';

@Component({
  template: `
    <app-query-date [(date)]="date" (dateSelected)="onSelected()"></app-query-date>
  `,
  standalone: true,
  imports: [QueryDateComponent],
})
class TestHostComponent {
  date = signal('2026-11-10');
  onSelected = jest.fn();
}

describe('QueryDateComponent', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let host: TestHostComponent;

  function input(): HTMLInputElement {
    return fixture.nativeElement.querySelector('input[type="date"]') as HTMLInputElement;
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [TestHostComponent, TranslateModule.forRoot()],
    });
    fixture = TestBed.createComponent(TestHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('變更日期時，雙向更新 date 並觸發 dateSelected', () => {
    expect(input().value).toBe('2026-11-10');

    input().value = '2026-11-06';
    input().dispatchEvent(new Event('change'));

    expect(host.date()).toBe('2026-11-06');
    expect(host.onSelected).toHaveBeenCalledTimes(1);
  });

  it('使用者清空日期時，還原原值且不觸發 dateSelected', () => {
    input().value = '';
    input().dispatchEvent(new Event('change'));

    expect(input().value).toBe('2026-11-10');
    expect(host.date()).toBe('2026-11-10');
    expect(host.onSelected).not.toHaveBeenCalled();
  });

  it('頁面把 date 設為空字串時，日期框顯示為空', () => {
    host.date.set('');
    fixture.detectChanges();

    expect(input().value).toBe('');
  });
});
