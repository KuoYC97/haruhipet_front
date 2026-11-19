import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { InputRadioComponent, RadioOption } from './input-radio';

@Component({
  imports: [InputRadioComponent, ReactiveFormsModule],
  template: `
    <app-input-radio [options]="options" [clearable]="clearable" [formControl]="control"></app-input-radio>
  `,
})
class HostComponent {
  options: RadioOption[] = [
    { label: '圓腳', value: 'round' },
    { label: '貓腳', value: 'cat' },
  ];
  clearable = true;
  control = new FormControl<unknown>('cat');
}

describe('InputRadioComponent', () => {
  let fixture: ComponentFixture<HostComponent>;

  function radios(): HTMLInputElement[] {
    return Array.from(fixture.nativeElement.querySelectorAll('input[type="radio"]'));
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent, NoopAnimationsModule] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
  });

  it('clearable 時再點一次已選的貓腳，清空為 null', () => {
    radios()[1].click();
    fixture.detectChanges();

    expect(fixture.componentInstance.control.value).toBeNull();
    expect(radios().map((r) => r.checked)).toEqual([false, false]);
  });

  it('預設（未開 clearable）再點一次已選的貓腳，維持原值', () => {
    fixture.componentInstance.clearable = false;
    fixture.detectChanges();

    radios()[1].click();
    fixture.detectChanges();

    expect(fixture.componentInstance.control.value).toBe('cat');
  });

  it('clearable 時點未選的圓腳，正常選取', () => {
    radios()[0].click();
    fixture.detectChanges();

    expect(fixture.componentInstance.control.value).toBe('round');
  });

  it('clearable 時點已選項目的文字標籤，只清空一次、不被重新選回', () => {
    (fixture.nativeElement.querySelectorAll('label')[1] as HTMLLabelElement).click();
    fixture.detectChanges();

    expect(fixture.componentInstance.control.value).toBeNull();
  });

  it('表單停用時，clearable 也不會清空', () => {
    fixture.componentInstance.control.disable();
    fixture.detectChanges();

    (fixture.nativeElement.querySelectorAll('label')[1] as HTMLLabelElement).click();
    fixture.detectChanges();

    expect(fixture.componentInstance.control.value).toBe('cat');
  });

  it('焦點離開群組時，表單標記為 touched', () => {
    radios()[0].dispatchEvent(new FocusEvent('focusout', { bubbles: true }));

    expect(fixture.componentInstance.control.touched).toBe(true);
  });

  it('焦點在群組內移動（圓腳 → 貓腳）時，不標記 touched', () => {
    radios()[0].dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: radios()[1] }));

    expect(fixture.componentInstance.control.touched).toBe(false);
  });
});
