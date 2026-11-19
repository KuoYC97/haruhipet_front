import { Component, OnInit } from '@angular/core';
import {
  AbstractControl,
  FormArray,
  FormControl,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { CommonModule } from '@angular/common';
import { EditBarComponent } from '../../../shared/edit/edit-bar/edit-bar';
import { FormFieldComponent } from '../../../shared/edit/forms/form-field/form-field';
import { EditGridComponent } from '../../../shared/edit/edit-grid/edit-grid';
import { InputNumberComponent } from '../../../shared/edit/forms/inputs/input-number/input-number';
import { InputRadioComponent, RadioOption } from '../../../shared/edit/forms/inputs/input-radio/input-radio';
import { MatDialogModule } from '@angular/material/dialog';
import { LayoutComponent } from '../../../shared/layout/layout';
import { EditSuper } from '../../../core/super/edit/edit-super';
import { CodeEntity, CodeItemEntity, CodeStatus, codeFormGroup } from '../../../models/code.model';
import { ColDef, ValueFormatterParams } from 'ag-grid-community';
import { MatTabsModule } from '@angular/material/tabs';
import { EditDialogComponent } from '../../../shared/edit/edit-dialog/edit-dialog';

@Component({
  selector: 'app-codeedit',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormFieldComponent,
    EditBarComponent,
    EditGridComponent,
    InputNumberComponent,
    InputRadioComponent,
    MatDialogModule,
    LayoutComponent,
    MatTabsModule,
    EditDialogComponent,
  ],
  templateUrl: './codeedit.component.html',
  styleUrl: './codeedit.component.scss',
})
export class CodeEditComponent extends EditSuper<CodeEntity> implements OnInit {
  form = codeFormGroup(this.fb);

  protected override statusSubject = '此類別';

  statusOptions: RadioOption[] = [
    { label: '啟用', value: 'ACTIVE' satisfies CodeStatus },
    { label: '停用', value: 'INACTIVE' satisfies CodeStatus },
  ];

  colDefs: ColDef<CodeItemEntity>[] = [
    { field: 'codeItemId', headerName: '代碼' },
    { field: 'name', headerName: '名稱' },
    { field: 'seq', headerName: '排序' },
    {
      field: 'status',
      headerName: '狀態',
      valueFormatter: (p: ValueFormatterParams<CodeItemEntity, CodeStatus>) => (p.value === 'ACTIVE' ? '啟用' : '停用'),
    },
  ];

  /** 開窗時這筆明細原本的代碼（新增為 null）；判斷重複時排除它自己 */
  private editingCodeItemId: string | null = null;

  /** 同一類別內代碼不可重複：在彈窗內就提示並擋下儲存，不必等存檔後由後端回報 */
  private uniqueCodeItemId = (control: AbstractControl): ValidationErrors | null => {
    const value: unknown = control.value;
    if (typeof value !== 'string' || !value) return null;
    const sameCount = (this.items.value as CodeItemEntity[]).filter((item) => item.codeItemId === value).length;
    const selfCount = value === this.editingCodeItemId ? 1 : 0;
    return sameCount - selfCount > 0 ? { server: '同一類別內代碼重複' } : null;
  };

  override dialogForm = this.fb.group({
    pk: [null as string | null],
    codeItemId: [null as string | null, [Validators.required, this.uniqueCodeItemId]],
    name: [null as string | null, Validators.required],
    seq: [0 as number | null],
    status: new FormControl<CodeStatus>('ACTIVE', { nonNullable: true, validators: Validators.required }),
  });

  override openDlg = (rowData?: unknown) => {
    this.editingCodeItemId = (rowData as CodeItemEntity | undefined)?.codeItemId ?? null;
    return this.createOpenDlg(() => this.dialogTemplate, this.dialogForm)(rowData);
  };

  get items(): FormArray {
    return this.form.get('items') as FormArray;
  }

  protected override setFormData(data: CodeEntity) {
    super.setFormData(data);

    this.items.clear();
    if (data?.items) {
      data.items.forEach((d: CodeItemEntity) => {
        this.items.push(this.createItemGroup(d));
      });
    }
  }

  createItemGroup = (data?: CodeItemEntity) => {
    return this.fb.group({
      pk: [data?.pk || null],
      codeItemId: [data?.codeItemId || null, Validators.required],
      name: [data?.name || null, Validators.required],
      seq: [data?.seq ?? 0],
      status: [data?.status || ('ACTIVE' satisfies CodeStatus), Validators.required],
    });
  };
}
