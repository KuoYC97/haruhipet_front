import { ChangeDetectionStrategy, Component, OnInit, TemplateRef, ViewChild, computed, signal } from '@angular/core';
import { FormArray, ReactiveFormsModule } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { ColDef, ValueFormatterParams } from 'ag-grid-community';
import { MatDialogModule } from '@angular/material/dialog';
import { MatTabsModule } from '@angular/material/tabs';
import { EditBarComponent } from '../../../shared/edit/edit-bar/edit-bar';
import { FormFieldComponent } from '../../../shared/edit/forms/form-field/form-field';
import { EditGridComponent } from '../../../shared/edit/edit-grid/edit-grid';
import { EditDialogComponent } from '../../../shared/edit/edit-dialog/edit-dialog';
import { InputNumberComponent } from '../../../shared/edit/forms/inputs/input-number/input-number';
import { InputRadioComponent, RadioOption } from '../../../shared/edit/forms/inputs/input-radio/input-radio';
import { InputSelectComponent, SelectOption } from '../../../shared/edit/forms/inputs/input-select/input-select';
import { formatAmount } from '../../../shared/pipes/amount/amount';
import { LayoutComponent } from '../../../shared/layout/layout';
import { EditSuper } from '../../../core/super/edit/edit-super';
import {
  SpeciesCoatEntity,
  SpeciesEntity,
  SpeciesSizeEntity,
  SpeciesStatus,
  SpeciesVarietyEntity,
  speciesCoatFormGroup,
  speciesFormGroup,
  speciesSizeFormGroup,
  speciesVarietyFormGroup,
} from '../../../models/species.model';

const statusFormatter = <T extends { status: SpeciesStatus }>(p: ValueFormatterParams<T, SpeciesStatus>) =>
  p.value === 'ACTIVE' ? '啟用' : '停用';

@Component({
  selector: 'app-speciesedit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    FormFieldComponent,
    EditBarComponent,
    EditGridComponent,
    InputNumberComponent,
    InputRadioComponent,
    InputSelectComponent,
    MatDialogModule,
    LayoutComponent,
    MatTabsModule,
    EditDialogComponent,
  ],
  templateUrl: './speciesedit.component.html',
  styleUrl: './speciesedit.component.scss',
})
export class SpeciesEditComponent extends EditSuper<SpeciesEntity> implements OnInit {
  @ViewChild('sizeDialogTemplate') sizeDialog?: TemplateRef<unknown>;
  @ViewChild('varietyDialogTemplate') varietyDialog?: TemplateRef<unknown>;
  @ViewChild('coatDialogTemplate') coatDialog?: TemplateRef<unknown>;

  form = speciesFormGroup(this.fb);

  protected override statusSubject = '此種類';

  statusOptions: RadioOption[] = [
    { label: '啟用', value: 'ACTIVE' satisfies SpeciesStatus },
    { label: '停用', value: 'INACTIVE' satisfies SpeciesStatus },
  ];

  /** 毛質明細的最新內容（含 pk），供建議毛質下拉選項使用 */
  private coatRows = toSignal(
    this.coats.valueChanges.pipe(map(() => this.coats.getRawValue() as SpeciesCoatEntity[])),
    { initialValue: [] as SpeciesCoatEntity[] },
  );

  /** 開窗編輯的品種原本的建議毛質；它已停用時仍要留在下拉，否則顯示空白、看起來像被清掉（species.md C-8） */
  private editingCoatUid = signal<string | null>(null);

  /** 建議毛質選項：只列已存檔（有 pk）且啟用的毛質；品種原本設定的毛質已停用則保留並標示 */
  coatOptions = computed<SelectOption[]>(() =>
    this.coatRows()
      .filter((c) => c.pk && (c.status === 'ACTIVE' || c.pk === this.editingCoatUid()))
      .map((c) => ({ label: c.status === 'ACTIVE' ? c.name : `${c.name}（停用）`, value: c.pk as string })),
  );

  sizeColDefs: ColDef<SpeciesSizeEntity>[] = [
    { field: 'status', headerName: '狀態', valueFormatter: statusFormatter },
    { field: 'weightMin', headerName: '體重下限', sort: 'asc' },
    { field: 'name', headerName: '體型名稱' },
  ];

  /** 建議毛質欄要顯示毛質名稱，毛質明細一變就產生新的欄位定義，Grid 才會重新格式化 */
  varietyColDefs = computed<ColDef<SpeciesVarietyEntity>[]>(() => {
    const coats = this.coatRows();
    return [
      { field: 'status', headerName: '狀態', valueFormatter: statusFormatter },
      { field: 'name', headerName: '品種名稱', sort: 'asc' },
      {
        field: 'fee',
        headerName: '加價金額',
        type: 'rightAligned',
        valueFormatter: (p: ValueFormatterParams<SpeciesVarietyEntity, number | null | undefined>) =>
          formatAmount(p.value),
      },
      {
        field: 'coattypeUid',
        headerName: '建議毛質',
        valueFormatter: (p: ValueFormatterParams<SpeciesVarietyEntity, string | null | undefined>) =>
          coats.find((c) => c.pk === p.value)?.name ?? '',
      },
    ];
  });

  coatColDefs: ColDef<SpeciesCoatEntity>[] = [
    { field: 'status', headerName: '狀態', valueFormatter: statusFormatter },
    { field: 'name', headerName: '毛質名稱', sort: 'asc' },
  ];

  sizeForm = speciesSizeFormGroup(this.fb);
  varietyForm = speciesVarietyFormGroup(this.fb);
  coatForm = speciesCoatFormGroup(this.fb);

  openSizeDlg = this.createOpenDlg(() => this.sizeDialog, this.sizeForm);
  private openVarietyDlgBase = this.createOpenDlg(() => this.varietyDialog, this.varietyForm);
  openVarietyDlg = (rowData?: unknown) => {
    this.editingCoatUid.set((rowData as SpeciesVarietyEntity | undefined)?.coattypeUid ?? null);
    return this.openVarietyDlgBase(rowData);
  };
  openCoatDlg = this.createOpenDlg(() => this.coatDialog, this.coatForm);

  get sizes(): FormArray {
    return this.form.get('sizes') as FormArray;
  }

  get varieties(): FormArray {
    return this.form.get('varieties') as FormArray;
  }

  get coats(): FormArray {
    return this.form.get('coats') as FormArray;
  }

  protected override setFormData(data: SpeciesEntity) {
    super.setFormData(data);

    this.sizes.clear();
    data?.sizes?.forEach((d) => this.sizes.push(this.createSizeGroup(d)));

    this.varieties.clear();
    data?.varieties?.forEach((d) => this.varieties.push(this.createVarietyGroup(d)));

    this.coats.clear();
    data?.coats?.forEach((d) => this.coats.push(this.createCoatGroup(d)));
  }

  createSizeGroup = (data?: SpeciesSizeEntity) => speciesSizeFormGroup(this.fb, data);
  createVarietyGroup = (data?: SpeciesVarietyEntity) => speciesVarietyFormGroup(this.fb, data);
  createCoatGroup = (data?: SpeciesCoatEntity) => speciesCoatFormGroup(this.fb, data);

  /** 毛質被已存檔的品種設為建議毛質時不可刪除，須先改品種 */
  checkCoatDelete = (row: SpeciesCoatEntity): string | null => {
    if (!row.pk) return null;
    const used = (this.varieties.getRawValue() as SpeciesVarietyEntity[]).find((v) => v.coattypeUid === row.pk);
    return used ? `毛質「${row.name}」已被品種「${used.name}」設為建議毛質，請先調整該品種` : null;
  };
}
