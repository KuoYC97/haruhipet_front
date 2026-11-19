import { Component, inject, OnInit, signal, effect, ViewChild, TemplateRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatRadioModule } from '@angular/material/radio';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatTabsModule } from '@angular/material/tabs';
import { ReactiveFormsModule, FormBuilder, FormGroup, FormArray, Validators } from '@angular/forms';
import { ColDef } from 'ag-grid-community';
import { of } from 'rxjs';

import { FormFieldComponent } from '../../shared/edit/forms/form-field/form-field';
import { InputSelectComponent, SelectOption } from '../../shared/edit/forms/inputs/input-select/input-select';
import { InputPopupComponent } from '../../shared/edit/forms/inputs/input-popup/input-popup';
import { InputDateComponent } from '../../shared/edit/forms/inputs/input-date/input-date';
import { InputNumberComponent } from '../../shared/edit/forms/inputs/input-number/input-number';
import { LayoutComponent } from '../../shared/layout/layout';
import { EditBarComponent } from '../../shared/edit/edit-bar/edit-bar';
import { EditGridComponent } from '../../shared/edit/edit-grid/edit-grid';
import { EditDialogComponent } from '../../shared/edit/edit-dialog/edit-dialog';
import { MemberDialogComponent } from '../../dialogs/member-dialog/member-dialog';

/** 測試沙盒用的明細列 */
interface TestDetailRow {
  pk?: string | null;
  name?: string;
  phone?: string;
}

@Component({
  selector: 'app-test',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatRadioModule,
    MatCheckboxModule,
    MatButtonModule,
    MatDialogModule,
    MatTabsModule,
    FormFieldComponent,
    InputSelectComponent,
    InputPopupComponent,
    InputDateComponent,
    InputNumberComponent,
    LayoutComponent,
    EditBarComponent,
    EditGridComponent,
    EditDialogComponent,
  ],
  templateUrl: './test.component.html',
  styleUrl: './test.component.scss',
})
export class TestComponent implements OnInit {
  private fb = inject(FormBuilder);
  private dialog = inject(MatDialog);

  memberDialog = MemberDialogComponent;

  form!: FormGroup;

  mode = signal<'a' | 'm' | 'b'>('m');
  editDlgMode = signal<'a' | 'm' | 'b'>('b');

  @ViewChild('dialogTemplate') dialogTemplate?: TemplateRef<unknown>;

  dialogForm = this.fb.group({
    pk: [null as string | null],
    name: [null as string | null, Validators.required],
    phone: [null as string | null, Validators.required],
  });

  deptOptions: SelectOption[] = [
    { label: '資訊部', value: 'it' },
    { label: '業務部', value: 'sales' },
    { label: '人事部', value: 'hr' },
  ];

  memberColDefs: ColDef[] = [
    { field: 'name', headerName: '姓名', minWidth: 100 },
    { field: 'phone', headerName: '電話', minWidth: 120 },
    { field: 'mobilePhone', headerName: '手機', minWidth: 120 },
    { field: 'birthday', headerName: '生日', minWidth: 110 },
    { field: 'address', headerName: '地址', minWidth: 200 },
  ];

  colDefs: ColDef[] = [
    { field: 'name', headerName: '聯絡人姓名' },
    { field: 'phone', headerName: '聯絡人電話' },
  ];

  get detailsArray(): FormArray {
    return this.form.get('details') as FormArray;
  }

  constructor() {
    effect(() => {
      if (this.mode() === 'b') {
        this.form?.disable();
      } else {
        this.form?.enable();
      }
    });
  }

  ngOnInit(): void {
    this.form = this.fb.group({
      account: ['admin_test', Validators.required],
      password: ['123456'],
      name: ['測試人員', Validators.required],
      email: ['test@example.com'],
      phone: [12345],
      address: ['台北市信義區'],
      department: ['it'],
      permission: ['admin'],
      memberName: ['王小明'],
      testDate: ['2026-05-25'],
      details: this.fb.array([
        this.createDetailGroup({ pk: '1', name: '張三', phone: '0911111111' }),
        this.createDetailGroup({ pk: '2', name: '李四', phone: '0922222222' }),
      ]),
    });
  }

  createDetailGroup = (item: TestDetailRow = {}) => {
    return this.fb.group({
      pk: [item.pk || null],
      name: [item.name || '', Validators.required],
      phone: [item.phone || '', Validators.required],
    });
  };

  onEdit() {
    this.mode.set('m');
  }

  onCancel() {
    this.mode.set('b');
  }

  onSave() {
    console.log(this.form.getRawValue());
  }

  openDlg = (rowData?: TestDetailRow) => {
    if (this.mode() === 'b') return of(null);
    if (!this.dialogTemplate) return of(null);

    this.editDlgMode.set(rowData ? 'm' : 'a');

    if (rowData) {
      this.dialogForm.patchValue(rowData);
    } else {
      this.dialogForm.reset();
    }

    const dialogRef = this.dialog.open(this.dialogTemplate, {
      maxWidth: 'none',
      disableClose: true,
    });
    return dialogRef.afterClosed();
  };
}
