import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { DatePicker } from 'primeng/datepicker';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { InputTimeComponent } from './input-time';

@Component({
  imports: [InputTimeComponent, ReactiveFormsModule],
  template: `
    <app-input-time [formControl]="control"></app-input-time>
  `,
})
class HostComponent {
  control = new FormControl<string | null>(null);
}

describe('InputTimeComponent', () => {
  let fixture: ComponentFixture<HostComponent>;

  function textInput(): HTMLInputElement {
    return fixture.nativeElement.querySelector('input');
  }

  /** 模擬使用者打字：PrimeNG 只處理 keydown 之後的 input 事件 */
  function typeInto(text: string): void {
    textInput().dispatchEvent(new KeyboardEvent('keydown'));
    textInput().value = text;
    textInput().dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HostComponent, NoopAnimationsModule],
    }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
  });

  it('表單寫入 "14:05" 時，以 24 小時制顯示 14:05（非 2:05 PM）', () => {
    fixture.componentInstance.control.setValue('14:05');
    fixture.detectChanges();

    expect(textInput().value).toBe('14:05');
  });

  it('使用者輸入 10:45 時，表單收到 "10:45" 字串', () => {
    typeInto('10:45');

    expect(fixture.componentInstance.control.value).toBe('10:45');
  });

  it('按清除鈕時，表單收到 null', () => {
    fixture.componentInstance.control.setValue('10:30');
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('[title="清除"]') as HTMLElement).click();
    fixture.detectChanges();

    expect(fixture.componentInstance.control.value).toBeNull();
    expect(textInput().value).toBe('');
  });

  it.each(['25:00', '10:75', 'abc'])('輸入無效的時間 %p 時，表單收到 null', (text) => {
    fixture.componentInstance.control.setValue('10:30');
    fixture.detectChanges();

    typeInto(text);

    expect(fixture.componentInstance.control.value).toBeNull();
  });

  it('表單停用時，輸入框停用、清除鈕隱藏', () => {
    fixture.componentInstance.control.setValue('10:30');
    fixture.componentInstance.control.disable();
    fixture.detectChanges();

    expect(textInput().disabled).toBe(true);
    expect(fixture.nativeElement.querySelector('[title="清除"]')).toBeNull();
  });

  it('離開輸入框時，表單標記為 touched', () => {
    textInput().dispatchEvent(new Event('blur'));

    expect(fixture.componentInstance.control.touched).toBe(true);
  });

  it('輸入無效的時間並離開後，保留使用者打的文字，表單標示 time 錯誤', () => {
    typeInto('14:65');
    textInput().dispatchEvent(new Event('blur'));
    fixture.detectChanges();

    expect(textInput().value).toBe('14:65');
    expect(fixture.componentInstance.control.errors).toEqual({ time: true });
  });

  it('清空輸入框不算錯誤', () => {
    fixture.componentInstance.control.setValue('10:30');
    fixture.detectChanges();

    typeInto('');

    expect(fixture.componentInstance.control.errors).toBeNull();
  });

  it('清除鈕是可用鍵盤操作的 button', () => {
    fixture.componentInstance.control.setValue('10:30');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[title="清除"]')?.tagName).toBe('BUTTON');
  });

  it('分鐘箭頭預設每次加減 5 分鐘', () => {
    const picker = fixture.debugElement.query(By.directive(DatePicker)).componentInstance as DatePicker;

    expect(picker.stepMinute).toBe(5);
  });

  /** 模擬非鍵盤輸入（貼上）：只有 input 事件，沒有 keydown */
  function pasteInto(text: string): void {
    textInput().value = text;
    textInput().dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertFromPaste' }));
    fixture.detectChanges();
  }

  it('貼上有效時間（沒有 keydown）時，表單收到 "HH:mm"', () => {
    pasteInto('09:15');

    expect(fixture.componentInstance.control.value).toBe('09:15');
  });

  it('貼上無效時間時，表單為 null 並帶 time 錯誤', () => {
    pasteInto('25:99');

    expect(fixture.componentInstance.control.value).toBeNull();
    expect(fixture.componentInstance.control.errors).toEqual({ time: true });
  });
});
