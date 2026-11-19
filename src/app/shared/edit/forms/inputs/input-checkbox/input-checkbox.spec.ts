import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { CheckboxOption, CheckboxValue, InputCheckboxComponent } from './input-checkbox';

@Component({
  imports: [InputCheckboxComponent, ReactiveFormsModule],
  template: `
    <app-input-checkbox [options]="options" ariaLabel="附加造型" [formControl]="control"></app-input-checkbox>
  `,
})
class HostComponent {
  options: CheckboxOption[] = [
    { label: '甲', value: 'a' },
    { label: '乙', value: 'b' },
    { label: '丙', value: 'c' },
  ];
  control = new FormControl<CheckboxValue[] | null>(null);
}

describe('InputCheckboxComponent', () => {
  let fixture: ComponentFixture<HostComponent>;

  function boxes(): HTMLInputElement[] {
    return Array.from(fixture.nativeElement.querySelectorAll('input[type="checkbox"]'));
  }

  function checkedStates(): boolean[] {
    return boxes().map((box) => box.checked);
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent, NoopAnimationsModule] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
  });

  it('表單寫入 ["b"] 時，只有乙被勾選', () => {
    fixture.componentInstance.control.setValue(['b']);
    fixture.detectChanges();

    expect(checkedStates()).toEqual([false, true, false]);
  });

  it('勾選甲時，表單收到依選項順序排列的陣列 ["a", "b"]', () => {
    fixture.componentInstance.control.setValue(['b']);
    fixture.detectChanges();

    boxes()[0].click();
    fixture.detectChanges();

    expect(fixture.componentInstance.control.value).toEqual(['a', 'b']);
  });

  it('取消勾選乙時，從陣列中移除', () => {
    fixture.componentInstance.control.setValue(['a', 'b']);
    fixture.detectChanges();

    boxes()[1].click();
    fixture.detectChanges();

    expect(fixture.componentInstance.control.value).toEqual(['a']);
    expect(checkedStates()).toEqual([true, false, false]);
  });

  it('表單停用時，所有勾選框停用', () => {
    fixture.componentInstance.control.disable();
    fixture.detectChanges();

    expect(boxes().map((box) => box.disabled)).toEqual([true, true, true]);
  });

  it('焦點在群組內移動（甲 → 乙）時，不標記 touched', () => {
    boxes()[0].dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: boxes()[1] }));

    expect(fixture.componentInstance.control.touched).toBe(false);
  });

  it('群組帶 role="group" 與 aria-label，螢幕閱讀器可讀出題目', () => {
    const group: HTMLElement = fixture.nativeElement.querySelector('[role="group"]');

    expect(group?.getAttribute('aria-label')).toBe('附加造型');
  });

  it('焦點離開元件時，表單標記為 touched', () => {
    boxes()[0].dispatchEvent(new FocusEvent('focusout', { bubbles: true }));

    expect(fixture.componentInstance.control.touched).toBe(true);
  });

  it('表單寫入 null 時全部不勾', () => {
    fixture.componentInstance.control.setValue(['a']);
    fixture.detectChanges();
    fixture.componentInstance.control.setValue(null);
    fixture.detectChanges();

    expect(checkedStates()).toEqual([false, false, false]);
  });

  it('選項清單沒有的既有值（如已停用的造型）在勾選其他項時保留，排在最後', () => {
    fixture.componentInstance.control.setValue(['retired', 'c']);
    fixture.detectChanges();

    boxes()[0].click();
    fixture.detectChanges();

    expect(fixture.componentInstance.control.value).toEqual(['a', 'c', 'retired']);
  });
});
