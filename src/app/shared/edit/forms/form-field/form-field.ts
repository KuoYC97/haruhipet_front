import { Component, ElementRef, afterRender, contentChild, inject, input } from '@angular/core';
import { NgControl } from '@angular/forms';

/** 需要欄位名稱的投影控制項；單選、複選以群組為單位，各選項本身已有文字 */
const LABELLED_CONTROLS = [
  '.field-content input:not([type=radio]):not([type=checkbox]):not([type=hidden])',
  '.field-content textarea',
  '.field-content mat-select',
  '.field-content mat-radio-group',
  '.field-content [role=group]',
].join(', ');

/** 標記 aria-label 由本元件設定，標題變動時可更新、頁面自帶的不覆寫 */
const AUTO_LABEL_ATTR = 'data-field-label';

/**
 * 表單欄位外包裝元件 (Form Field Component)
 *
 * 用於定義統一的表單輸入區塊結構。自動處理標題對齊、寬度彈性配置、必填紅色星號標記、
 * 以及響應式斷點（在寬度小於 768px 時會自動轉為上下堆疊）。
 *
 * 標題區塊是純視覺元素（`div`，非 `label`）——輸入控制項由 `ng-content` 投影進來，無法建立 `label for` 關聯；
 * 改由本元件在每次渲染後，把 `title` 設為投影進來的輸入框（input、textarea、下拉、單選群組、複選群組）的
 * `aria-label`，螢幕閱讀器即可念出欄位名稱。控制項已自帶 `aria-label` 時不覆寫。
 *
 * 後端欄位驗證錯誤：投影進來的控制項帶 `server` 錯誤（`EditSuper.onSave()` 依 Problem Details
 * 的 `errors` 設定）時，輸入框標紅框，下方顯示錯誤訊息，該列高度隨之撐開；使用者修改值後自動消失。
 * 頁面不需額外綁定。
 *
 * @example
 * ```html
 * <!-- 基礎用法 -->
 * <app-form-field title="姓名" [required]="true" [width]="50">
 *   <input class="k-input" type="text" />
 * </app-form-field>
 * ```
 */
@Component({
  selector: 'app-form-field',
  standalone: true,
  imports: [],
  template: `
    <div class="field-container" [style.flex-basis.%]="width()" [class.fixed-h]="isFixedHeight() && !serverError()">
      <div [style.width.px]="titleWidth()" [class]="'field-title ' + titleClass()" [title]="title()">
        <div class="title-wrapper">
          @if (required()) {
            <span class="required-mark">*</span>
          }
          <span class="title-text">{{ title() }}</span>
        </div>
      </div>

      <div class="field-body" [class.k-field-error]="!!serverError()">
        <div class="field-content">
          <ng-content></ng-content>
        </div>
        @if (serverError(); as message) {
          <div class="field-error" role="alert">{{ message }}</div>
        }
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: contents;
      }

      .field-container {
        display: inline-flex;
        align-items: stretch;
        vertical-align: top;
        min-width: 0;
        box-sizing: border-box;
        padding: 4px;
        gap: 8px;
        flex-shrink: 0;

        &.fixed-h {
          @media (min-width: 768px) {
            height: 40px;
          }
        }

        @media (max-width: 768px) {
          display: flex;
          flex-basis: 100% !important;
          flex-direction: column !important;
          height: auto !important;
          gap: 0px !important;
        }
      }

      .field-title {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        flex-shrink: 0;
        color: #374151;
        min-width: 0;

        @media (max-width: 768px) {
          width: 100% !important;
          justify-content: flex-start !important;
        }
      }

      .title-wrapper {
        display: flex;
        align-items: center;
        min-width: 0;
      }

      .required-mark {
        color: #ef4444;
        margin-right: 4px;
        font-weight: bold;
        flex-shrink: 0;
      }

      .title-text {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .field-body {
        flex-grow: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
      }

      .field-error {
        margin-top: 2px;
        color: var(--k-input-error-color);
        font-size: 12px;
        line-height: 16px;
      }

      .field-content {
        flex-grow: 1;
        min-width: 0;
        display: flex;
        align-items: stretch;

        @media (max-width: 768px) {
          width: 100% !important;
          min-height: 32px;
          height: auto;
        }
      }

      @media (max-width: 768px) {
        /* 自動隱藏空佔位符：當標題為空且內容區也沒有任何子元素時，隱藏整個容器 */
        .field-container:not(:has(.truncate:not(:empty))):not(:has(.field-content > *)) {
          display: none !important;
        }
      }
    `,
  ],
})
export class FormFieldComponent {
  title = input<string>('');
  width = input<number>(100);
  titleWidth = input<number>(140);
  required = input<boolean>(false);
  isFixedHeight = input<boolean>(true);
  titleClass = input<string>('');

  private control = contentChild(NgControl);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    // 投影內容可能晚於本元件渲染（@if、第三方元件），每次渲染後補上
    afterRender(() => this.labelControls());
  }

  /** 把欄位標題設為投影控制項的 aria-label；只更新自己設過的，不覆寫頁面自帶的 */
  private labelControls(): void {
    const title = this.title().trim();
    if (!title) return;
    const controls = this.host.nativeElement.querySelectorAll<HTMLElement>(LABELLED_CONTROLS);
    controls.forEach((el) => {
      const own = el.hasAttribute(AUTO_LABEL_ATTR);
      if (el.hasAttribute('aria-label') && !own) return;
      if (el.getAttribute('aria-label') !== title) el.setAttribute('aria-label', title);
      if (!own) el.setAttribute(AUTO_LABEL_ATTR, '');
    });
  }

  /** 投影控制項的後端驗證錯誤訊息；非 signal 來源，由變更偵測重新取值 */
  protected serverError(): string | null {
    const message: unknown = this.control()?.errors?.['server'];
    return typeof message === 'string' ? message : null;
  }
}
