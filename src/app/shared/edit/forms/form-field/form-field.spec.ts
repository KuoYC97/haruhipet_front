import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormFieldComponent } from './form-field';

describe('FormFieldComponent', () => {
  let component: FormFieldComponent;
  let fixture: ComponentFixture<FormFieldComponent>;
  let element: HTMLElement;

  // 1. 在每個測試案例跑之前，先設定 Angular 測試環境 (TestBed)
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormFieldComponent], // Standalone 組件要放在 imports 中
    }).compileComponents();

    // 2. 建立組件的測試實例與夾具 (Fixture)
    fixture = TestBed.createComponent(FormFieldComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement; // 取得渲染出來的 HTML 元素
  });

  // 測試 1：組件是否被成功建立
  it('要成功建立組件實例', () => {
    expect(component).toBeTruthy();
  });

  // 測試 2：測試 `title` 是否有正確顯示在畫面上
  it('要正確顯示傳入的標題 (title)', () => {
    fixture.componentRef.setInput('title', '會員姓名');

    // 🔔 關鍵：手動通知 Angular 更新畫面 (Change Detection)
    fixture.detectChanges();

    // 取得標題文字的 span，並驗證其文字內容
    const titleTextSpan = element.querySelector('.title-text');
    expect(titleTextSpan?.textContent?.trim()).toBe('會員姓名');
  });

  // 測試 3：測試當 `required` 為 true 時，是否會顯示紅色星號 `*`
  it('當 required 為 true 時，應該顯示必填紅星標記', () => {
    fixture.componentRef.setInput('required', false);
    fixture.detectChanges();
    let requiredMark = element.querySelector('.required-mark');
    expect(requiredMark).toBeNull();

    fixture.componentRef.setInput('required', true);
    fixture.detectChanges();
    requiredMark = element.querySelector('.required-mark');
    expect(requiredMark).not.toBeNull();
    expect(requiredMark?.textContent).toBe('*');
  });

  // 測試 4：測試 `width` 是否正確改變彈性容器的 flex-basis
  it('根據 width 屬性設定外層容器的 flex-basis 百分比', () => {
    fixture.componentRef.setInput('width', 45);
    fixture.detectChanges();

    const container = element.querySelector('.field-container') as HTMLElement;
    expect(container.style.flexBasis).toBe('45%');
  });

  // 測試 5：測試 `isFixedHeight` 是否控制 CSS Class `fixed-h` 的加入
  it('根據 isFixedHeight 控制 fixed-h Class', () => {
    fixture.componentRef.setInput('isFixedHeight', true);
    fixture.detectChanges();
    const container = element.querySelector('.field-container');
    expect(container?.classList.contains('fixed-h')).toBe(true);

    fixture.componentRef.setInput('isFixedHeight', false);
    fixture.detectChanges();
    expect(container?.classList.contains('fixed-h')).toBe(false);
  });
});

@Component({
  imports: [FormFieldComponent, ReactiveFormsModule],
  template: `
    <form [formGroup]="form">
      <app-form-field title="身分證">
        <input class="k-input" formControlName="identityNo" />
      </app-form-field>
    </form>
  `,
})
class HostComponent {
  form = new FormBuilder().group({ identityNo: ['', Validators.required] });
}

describe('FormFieldComponent 後端欄位錯誤顯示', () => {
  let fixture: ComponentFixture<HostComponent>;
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    element = fixture.nativeElement;
    fixture.detectChanges();
  });

  it('投影進來的控制項有 server 錯誤時，顯示錯誤訊息', () => {
    fixture.componentInstance.form.get('identityNo')?.setErrors({ server: '身分證字數不正確' });
    fixture.detectChanges();

    expect(element.querySelector('[role="alert"]')?.textContent?.trim()).toBe('身分證字數不正確');
  });

  it('只有前端驗證錯誤（如 required）時，不顯示訊息', () => {
    fixture.componentInstance.form.get('identityNo')?.markAsTouched();
    fixture.detectChanges();

    expect(element.querySelector('[role="alert"]')).toBeNull();
  });

  it('使用者修改值後，server 錯誤隨重新驗證消失', () => {
    const control = fixture.componentInstance.form.get('identityNo');
    control?.setErrors({ server: '身分證字數不正確' });
    fixture.detectChanges();

    control?.setValue('A123456789');
    fixture.detectChanges();

    expect(element.querySelector('[role="alert"]')).toBeNull();
  });
});

@Component({
  imports: [FormFieldComponent],
  template: `
    <app-form-field [title]="title">
      <input id="plain" />
    </app-form-field>
    <app-form-field title="自訂">
      <input id="custom" aria-label="頁面自帶名稱" />
    </app-form-field>
    <app-form-field title="性別">
      <input id="radio" type="radio" />
    </app-form-field>
  `,
})
class LabelHostComponent {
  title = '毛孩名稱';
}

describe('FormFieldComponent 欄位名稱（aria-label）', () => {
  let fixture: ComponentFixture<LabelHostComponent>;
  const byId = (id: string) => fixture.nativeElement.querySelector(`#${id}`) as HTMLInputElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [LabelHostComponent] }).compileComponents();
    fixture = TestBed.createComponent(LabelHostComponent);
    fixture.detectChanges();
  });

  it('把標題設為投影輸入框的 aria-label', () => {
    expect(byId('plain').getAttribute('aria-label')).toBe('毛孩名稱');
  });

  it('標題變更時一併更新', () => {
    fixture.componentInstance.title = '暱稱';
    fixture.detectChanges();

    expect(byId('plain').getAttribute('aria-label')).toBe('暱稱');
  });

  it('不覆寫頁面自帶的 aria-label', () => {
    expect(byId('custom').getAttribute('aria-label')).toBe('頁面自帶名稱');
  });

  it('單選按鈕本身不加（以群組為單位）', () => {
    expect(byId('radio').hasAttribute('aria-label')).toBe(false);
  });
});
