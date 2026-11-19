import { ComponentFixture, TestBed } from '@angular/core/testing';
import { QueryBarComponent } from './query-bar';
import { TranslateModule } from '@ngx-translate/core';
import { Component, signal } from '@angular/core';

@Component({
  template: `
    <app-query-bar
      [showAdd]="showAdd"
      [showSearch]="showSearch"
      [showKeyword]="showKeyword"
      [(keyword)]="keyword"
      [showInactiveToggle]="showInactiveToggle"
      [(includeInactive)]="includeInactive"
      [showDate]="showDate"
      [(date)]="date"
      (add)="onAdd()"
      (searchClick)="onSearch()"
    >
      <button id="custom-btn">Custom Button</button>
    </app-query-bar>
  `,
  standalone: true,
  imports: [QueryBarComponent],
})
class TestHostComponent {
  showAdd = true;
  showSearch = false;
  showKeyword = false;
  showInactiveToggle = false;
  includeInactive = signal(false);
  keyword = signal('');
  showDate = false;
  date = signal('2026-11-10');

  onAdd = jest.fn();
  onSearch = jest.fn();
}

describe('QueryBarComponent', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let hostComponent: TestHostComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent, TranslateModule.forRoot()],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    hostComponent = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('應該成功建立元件', () => {
    const queryBar = fixture.nativeElement.querySelector('app-query-bar');
    expect(queryBar).toBeTruthy();
  });

  it('預設情況下應只顯示新增按鈕，不顯示查詢按鈕', () => {
    const buttons = fixture.nativeElement.querySelectorAll('.k-barbutton');
    expect(buttons.length).toBe(1);
    expect(buttons[0].textContent).toContain('common.add');
  });

  it('點擊新增按鈕時，應觸發 add 的 output 函式', () => {
    const addButton = fixture.nativeElement.querySelector('.k-barbutton') as HTMLButtonElement;
    addButton.click();
    fixture.detectChanges();

    expect(hostComponent.onAdd).toHaveBeenCalled();
  });

  it('當 showSearch 為 true 且 showAdd 為 false 時，應只顯示查詢按鈕並能觸發 search', () => {
    hostComponent.showAdd = false;
    hostComponent.showSearch = true;
    fixture.detectChanges();

    const buttons = fixture.nativeElement.querySelectorAll('.k-barbutton');
    expect(buttons.length).toBe(1);
    expect(buttons[0].textContent).toContain('common.search');

    const searchButton = buttons[0] as HTMLButtonElement;
    searchButton.click();
    fixture.detectChanges();

    expect(hostComponent.onSearch).toHaveBeenCalled();
  });

  it('應正確支援內容投影 (ng-content)', () => {
    const customBtn = fixture.nativeElement.querySelector('#custom-btn');
    expect(customBtn).toBeTruthy();
    expect(customBtn.textContent).toContain('Custom Button');
  });

  it('未傳入 showInactiveToggle 時，不顯示勾選框', () => {
    const checkbox = fixture.nativeElement.querySelector('mat-checkbox');
    expect(checkbox).toBeFalsy();
  });

  it('showInactiveToggle 為 true 時，顯示未勾選的「顯示停用」勾選框', () => {
    hostComponent.showInactiveToggle = true;
    fixture.detectChanges();

    const checkbox = fixture.nativeElement.querySelector('mat-checkbox');
    expect(checkbox).toBeTruthy();
    expect(checkbox.textContent).toContain('common.show_inactive');

    const input = checkbox.querySelector('input[type="checkbox"]') as HTMLInputElement;
    expect(input.checked).toBe(false);
  });

  it('點擊勾選框後，應雙向更新 includeInactive 為 true', () => {
    hostComponent.showInactiveToggle = true;
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('mat-checkbox input[type="checkbox"]') as HTMLInputElement;
    input.click();
    fixture.detectChanges();

    expect(hostComponent.includeInactive()).toBe(true);
  });

  it('有勾選框時，新增／查詢按鈕在前、勾選框在後', () => {
    hostComponent.showSearch = true;
    hostComponent.showInactiveToggle = true;
    fixture.detectChanges();

    const buttons = fixture.nativeElement.querySelectorAll('.k-barbutton');
    const lastButton = buttons[buttons.length - 1] as HTMLElement;
    const checkbox = fixture.nativeElement.querySelector('mat-checkbox') as HTMLElement;

    expect(lastButton.compareDocumentPosition(checkbox) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('showKeyword 為 true 時，依序為新增按鈕、放大鏡查詢鈕、關鍵字框、勾選框', () => {
    hostComponent.showKeyword = true;
    hostComponent.showInactiveToggle = true;
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const addButton = el.querySelector('.k-barbutton') as HTMLElement;
    const keywordInput = el.querySelector('input[type="text"]') as HTMLElement;
    const searchIconButton = el.querySelector('button[aria-label="common.search"]') as HTMLElement;
    const checkbox = el.querySelector('mat-checkbox') as HTMLElement;

    expect(searchIconButton).toBeTruthy();
    const follows = (a: HTMLElement, b: HTMLElement) =>
      Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(follows(addButton, searchIconButton)).toBe(true);
    expect(follows(searchIconButton, keywordInput)).toBe(true);
    expect(follows(keywordInput, checkbox)).toBe(true);
  });

  it('在關鍵字框輸入文字後，應雙向更新 keyword', () => {
    hostComponent.showKeyword = true;
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('input[type="text"]') as HTMLInputElement;
    input.value = '小白';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(hostComponent.keyword()).toBe('小白');
  });

  it('在關鍵字框按 Enter 或點放大鏡查詢鈕，都應觸發 searchClick', () => {
    hostComponent.showKeyword = true;
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const input = el.querySelector('input[type="text"]') as HTMLInputElement;
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(hostComponent.onSearch).toHaveBeenCalledTimes(1);

    (el.querySelector('button[aria-label="common.search"]') as HTMLButtonElement).click();
    expect(hostComponent.onSearch).toHaveBeenCalledTimes(2);
  });

  it('未傳入 showDate 時，不顯示日期框', () => {
    expect(fixture.nativeElement.querySelector('input[type="date"]')).toBeFalsy();
  });

  it('變更日期時，應雙向更新 date 並觸發 searchClick', () => {
    hostComponent.showDate = true;
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('input[type="date"]') as HTMLInputElement;
    expect(input.value).toBe('2026-11-10');

    input.value = '2026-11-06';
    input.dispatchEvent(new Event('change'));

    expect(hostComponent.date()).toBe('2026-11-06');
    expect(hostComponent.onSearch).toHaveBeenCalledTimes(1);
  });

  it('清空日期時，還原原值且不觸發 searchClick', () => {
    hostComponent.showDate = true;
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('input[type="date"]') as HTMLInputElement;
    input.value = '';
    input.dispatchEvent(new Event('change'));

    expect(input.value).toBe('2026-11-10');
    expect(hostComponent.date()).toBe('2026-11-10');
    expect(hostComponent.onSearch).not.toHaveBeenCalled();
  });
});
