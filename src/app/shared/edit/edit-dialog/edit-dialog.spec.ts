import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EditDialogComponent } from './edit-dialog';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatDialogRef } from '@angular/material/dialog';
import { TranslateModule } from '@ngx-translate/core';

describe('EditDialogComponent', () => {
  let component: EditDialogComponent;
  let fixture: ComponentFixture<EditDialogComponent>;
  let mockMatDialogRef: { close: jest.Mock };
  let formGroup: FormGroup;

  beforeEach(async () => {
    mockMatDialogRef = {
      close: jest.fn(),
    };

    formGroup = new FormGroup({
      name: new FormControl('初始值'),
      age: new FormControl(25),
    });

    await TestBed.configureTestingModule({
      imports: [EditDialogComponent, ReactiveFormsModule, TranslateModule.forRoot()],
      providers: [{ provide: MatDialogRef, useValue: mockMatDialogRef }],
    }).compileComponents();

    fixture = TestBed.createComponent(EditDialogComponent);
    component = fixture.componentInstance;

    // 設定 required inputs
    fixture.componentRef.setInput('title', '測試編輯對話框');
    fixture.componentRef.setInput('form', formGroup);
    fixture.componentRef.setInput('mode', 'm'); // 預設修改模式

    fixture.detectChanges();
  });

  it('應該成功建立元件', () => {
    expect(component).toBeTruthy();
  });

  describe('初始與模式效果 (effect)', () => {
    it('當 mode 為 m (修改) 時，isEditing 應為 false 且表單被禁用', () => {
      expect(component.isEditing()).toBe(false);
      expect(formGroup.disabled).toBe(true);
    });

    it('當 mode 為 a (新增) 時，isEditing 應為 true 且表單被啟用', () => {
      fixture.componentRef.setInput('mode', 'a');
      fixture.detectChanges();

      expect(component.isEditing()).toBe(true);
      expect(formGroup.enabled).toBe(true);
    });
  });

  describe('valueChanges 不因啟用／禁用重發', () => {
    it('進入唯讀（禁用表單）時，各控制項不發 valueChanges', () => {
      const emitted: unknown[] = [];
      formGroup.controls['name'].valueChanges.subscribe((value) => emitted.push(value));
      fixture.componentRef.setInput('mode', 'a');
      fixture.detectChanges();
      emitted.length = 0;

      fixture.componentRef.setInput('mode', 'm');
      fixture.detectChanges();

      expect(formGroup.disabled).toBe(true);
      expect(emitted).toEqual([]);
    });

    it('按「編輯」啟用表單時，各控制項不發 valueChanges', () => {
      const emitted: unknown[] = [];
      formGroup.controls['name'].valueChanges.subscribe((value) => emitted.push(value));

      component.onEdit();
      fixture.detectChanges();

      expect(formGroup.enabled).toBe(true);
      expect(emitted).toEqual([]);
    });
  });

  describe('編輯操作與方法測試', () => {
    it('當呼叫 onEdit 時，應將 isEditing 設為 true 並且啟用表單', () => {
      expect(component.isEditing()).toBe(false);
      expect(formGroup.disabled).toBe(true);

      component.onEdit();
      fixture.detectChanges();

      expect(component.isEditing()).toBe(true);
      expect(formGroup.enabled).toBe(true);
    });

    it('當呼叫 onSave 時，應將表單的 raw value 傳回給 dialogRef.close', () => {
      component.onEdit();
      fixture.detectChanges();

      formGroup.patchValue({ name: '更新後的值' });
      component.onSave();

      expect(mockMatDialogRef.close).toHaveBeenCalledWith({ name: '更新後的值', age: 25 });
    });

    it('當呼叫 onClose 時，應直接關閉對話框，不傳回值', () => {
      component.onClose();
      expect(mockMatDialogRef.close).toHaveBeenCalledWith();
    });

    it('當 mode 為 a (新增) 呼叫 onCancel 時，應直接關閉對話框', () => {
      fixture.componentRef.setInput('mode', 'a');
      fixture.detectChanges();

      component.onCancel();
      expect(mockMatDialogRef.close).toHaveBeenCalledWith();
    });

    it('當 mode 為 m (修改) 且處於編輯狀態時，呼叫 onCancel 應該將表單重設回 initialValue 且結束編輯狀態', () => {
      // 進入編輯狀態
      component.onEdit();
      fixture.detectChanges();

      // 修改值
      formGroup.patchValue({ name: '暫存修改值', age: 99 });
      expect(formGroup.getRawValue()).toEqual({ name: '暫存修改值', age: 99 });

      // 取消編輯
      component.onCancel();
      fixture.detectChanges();

      expect(component.isEditing()).toBe(false);
      expect(formGroup.disabled).toBe(true);
      expect(formGroup.getRawValue()).toEqual({ name: '初始值', age: 25 });
      expect(mockMatDialogRef.close).not.toHaveBeenCalled();
    });

    it('當 mode 為 m (修改) 且非編輯狀態時，呼叫 onCancel 應該直接關閉對話框', () => {
      expect(component.isEditing()).toBe(false);

      component.onCancel();
      expect(mockMatDialogRef.close).toHaveBeenCalledWith();
    });
  });
});
