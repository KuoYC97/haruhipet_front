import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EditBarComponent } from './edit-bar';
import { TranslateModule } from '@ngx-translate/core';
import { Component } from '@angular/core';

@Component({
  template: `
    <app-edit-bar
      [mode]="mode"
      [showDelete]="showDelete"
      [showStatus]="showStatus"
      [isActive]="isActive"
      [statusDisabled]="statusDisabled"
      (add)="onAdd()"
      (edit)="onEdit()"
      (delete)="onDelete()"
      (save)="onSave()"
      (cancelClick)="onCancel()"
      (statusToggle)="onStatusToggle()"
    >
      <button id="custom-edit-btn">Custom</button>
    </app-edit-bar>
  `,
  standalone: true,
  imports: [EditBarComponent],
})
class TestHostComponent {
  mode: 'a' | 'm' | 'b' = 'b';
  showDelete = true;
  showStatus = false;
  isActive = false;
  statusDisabled = false;

  onAdd = jest.fn();
  onEdit = jest.fn();
  onDelete = jest.fn();
  onSave = jest.fn();
  onCancel = jest.fn();
  onStatusToggle = jest.fn();
}

describe('EditBarComponent', () => {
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
    const editBar = fixture.nativeElement.querySelector('app-edit-bar');
    expect(editBar).toBeTruthy();
  });

  describe('模式 B（檢視模式）測試', () => {
    beforeEach(() => {
      hostComponent.mode = 'b';
      fixture.detectChanges();
    });

    it('應只顯示新增、編輯、刪除按鈕，點擊時觸發對應的 Output 事件', () => {
      const buttons = fixture.nativeElement.querySelectorAll('.k-barbutton');
      // 應顯示新增、編輯、刪除三個按鈕
      expect(buttons.length).toBe(3);
      expect(buttons[0].textContent).toContain('common.add');
      expect(buttons[1].textContent).toContain('common.edit');
      expect(buttons[2].textContent).toContain('common.delete');

      // 點擊新增
      (buttons[0] as HTMLButtonElement).click();
      expect(hostComponent.onAdd).toHaveBeenCalled();

      // 點擊編輯
      (buttons[1] as HTMLButtonElement).click();
      expect(hostComponent.onEdit).toHaveBeenCalled();

      // 點擊刪除
      (buttons[2] as HTMLButtonElement).click();
      expect(hostComponent.onDelete).toHaveBeenCalled();
    });

    it('當設定 showDelete 為 false 時，應隱藏刪除按鈕', () => {
      hostComponent.showDelete = false;
      fixture.detectChanges();

      const buttons = fixture.nativeElement.querySelectorAll('.k-barbutton');
      expect(buttons.length).toBe(2);
      expect(buttons[0].textContent).toContain('common.add');
      expect(buttons[1].textContent).toContain('common.edit');
    });
  });

  describe('模式 A / M（編輯/修改模式）測試', () => {
    it('應只顯示儲存、取消按鈕，點擊時觸發對應的 Output 事件', () => {
      hostComponent.mode = 'a';
      fixture.detectChanges();

      const buttons = fixture.nativeElement.querySelectorAll('.k-barbutton');
      // 應只顯示儲存與取消兩個按鈕
      expect(buttons.length).toBe(2);
      expect(buttons[0].textContent).toContain('common.save');
      expect(buttons[1].textContent).toContain('common.cancel');

      // 點擊儲存
      (buttons[0] as HTMLButtonElement).click();
      expect(hostComponent.onSave).toHaveBeenCalled();

      // 點擊取消
      (buttons[1] as HTMLButtonElement).click();
      expect(hostComponent.onCancel).toHaveBeenCalled();
    });
  });

  it('應正確支援內容投影 (ng-content)', () => {
    const customBtn = fixture.nativeElement.querySelector('#custom-edit-btn');
    expect(customBtn).toBeTruthy();
    expect(customBtn.textContent).toContain('Custom');
  });

  describe('啟用/停用按鈕（showStatus）測試', () => {
    beforeEach(() => {
      hostComponent.mode = 'b';
    });

    it('showStatus 預設 false 時不顯示啟用/停用按鈕', () => {
      fixture.detectChanges();

      const buttons = fixture.nativeElement.querySelectorAll('.k-barbutton');
      expect(buttons.length).toBe(3);
    });

    it('showStatus 為 true 且 isActive 為 true 時顯示「停用」，點擊觸發 statusToggle', () => {
      hostComponent.showStatus = true;
      hostComponent.isActive = true;
      fixture.detectChanges();

      const buttons = fixture.nativeElement.querySelectorAll('.k-barbutton');
      expect(buttons.length).toBe(4);
      const statusBtn = buttons[3] as HTMLButtonElement;
      expect(statusBtn.textContent).toContain('停用');

      statusBtn.click();
      expect(hostComponent.onStatusToggle).toHaveBeenCalled();
    });

    it('showStatus 為 true 且 isActive 為 false 時顯示「啟用」', () => {
      hostComponent.showStatus = true;
      hostComponent.isActive = false;
      fixture.detectChanges();

      const buttons = fixture.nativeElement.querySelectorAll('.k-barbutton');
      const statusBtn = buttons[3] as HTMLButtonElement;
      expect(statusBtn.textContent).toContain('啟用');
    });

    it('statusDisabled 為 true 時停用/啟用按鈕應被禁用', () => {
      hostComponent.showStatus = true;
      hostComponent.statusDisabled = true;
      fixture.detectChanges();

      const buttons = fixture.nativeElement.querySelectorAll('.k-barbutton');
      const statusBtn = buttons[3] as HTMLButtonElement;
      expect(statusBtn.disabled).toBe(true);
    });
  });
});
