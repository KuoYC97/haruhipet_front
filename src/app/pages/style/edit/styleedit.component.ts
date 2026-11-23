import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  TemplateRef,
  ViewChild,
  computed,
  signal,
  inject,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormArray, ReactiveFormsModule } from '@angular/forms';
import { startWith } from 'rxjs';
import { ColDef, ValueFormatterParams } from 'ag-grid-community';
import { MatDialogModule } from '@angular/material/dialog';
import { MatTabsModule } from '@angular/material/tabs';
import { EditBarComponent } from '../../../shared/edit/edit-bar/edit-bar';
import { FormFieldComponent } from '../../../shared/edit/forms/form-field/form-field';
import { EditGridComponent } from '../../../shared/edit/edit-grid/edit-grid';
import { EditDialogComponent } from '../../../shared/edit/edit-dialog/edit-dialog';
import { InputNumberComponent } from '../../../shared/edit/forms/inputs/input-number/input-number';
import { InputSelectComponent } from '../../../shared/edit/forms/inputs/input-select/input-select';
import { InputRadioComponent, RadioOption } from '../../../shared/edit/forms/inputs/input-radio/input-radio';
import { selectableOptions } from '../../../shared/utils/selectable-options';
import { LayoutComponent } from '../../../shared/layout/layout';
import { EditSuper } from '../../../core/super/edit/edit-super';
import { SpeciesEntity } from '../../../models/species.model';
import {
  StyleEntity,
  StyleIsMulti,
  StyleItemEntity,
  StyleStatus,
  styleFormGroup,
  styleItemFormGroup,
} from '../../../models/style.model';
import { SpeciesOptionsService } from '../../../core/services/species/species-options.service';

@Component({
  selector: 'app-styleedit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    FormFieldComponent,
    EditBarComponent,
    EditGridComponent,
    EditDialogComponent,
    InputNumberComponent,
    InputSelectComponent,
    InputRadioComponent,
    MatDialogModule,
    MatTabsModule,
    LayoutComponent,
  ],
  templateUrl: './styleedit.component.html',
  styleUrl: './styleedit.component.scss',
})
export class StyleEditComponent extends EditSuper<StyleEntity> implements OnInit {
  private speciesSource = inject(SpeciesOptionsService);
  @ViewChild('itemDialogTemplate') itemDialog?: TemplateRef<unknown>;

  protected override statusSubject = '此部位';

  form = styleFormGroup(this.fb);
  itemForm = styleItemFormGroup(this.fb);

  isMultiOptions: RadioOption[] = [
    { label: '單選', value: 'N' satisfies StyleIsMulti },
    { label: '複選', value: 'Y' satisfies StyleIsMulti },
  ];

  statusOptions: RadioOption[] = [
    { label: '啟用', value: 'ACTIVE' satisfies StyleStatus },
    { label: '停用', value: 'INACTIVE' satisfies StyleStatus },
  ];

  /** GraphQL `speciesOptions` 的原始結果（含停用），載入一次 */
  private allSpecies = signal<SpeciesEntity[]>([]);

  private speciesUid = toSignal(
    this.form.controls.speciesUid.valueChanges.pipe(startWith(this.form.controls.speciesUid.value)),
    { initialValue: this.form.controls.speciesUid.value },
  );

  /** 種類：啟用項目＋目前已選（僅新增模式的下拉會用到） */
  speciesOptions = computed(() => selectableOptions(this.allSpecies(), this.speciesUid()));
  /** 非新增模式以唯讀文字顯示種類名稱 */
  speciesName = computed(() => this.allSpecies().find((s) => s.pk === this.speciesUid())?.name ?? '');

  itemColDefs: ColDef<StyleItemEntity>[] = [
    {
      field: 'status',
      headerName: '狀態',
      valueFormatter: (p: ValueFormatterParams<StyleItemEntity, StyleStatus>) =>
        p.value === 'ACTIVE' ? '啟用' : '停用',
    },
    { field: 'seq', headerName: '排序', sort: 'asc' },
    { field: 'name', headerName: '選項名稱' },
  ];

  get items(): FormArray {
    return this.form.get('items') as FormArray;
  }

  createItemGroup = (data?: StyleItemEntity) => styleItemFormGroup(this.fb, data);

  /** 新增時 reset() 回到 nonNullable 初始值，即預設 seq=0、status=ACTIVE */
  openItemDlg = this.createOpenDlg(() => this.itemDialog, this.itemForm);

  override ngOnInit(): void {
    super.ngOnInit();

    this.speciesSource
      .all()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.allSpecies.set(res),
        error: (err) => console.error('Species list error:', err),
      });
  }

  protected override setFormData(data: StyleEntity): void {
    super.setFormData(data);
    this.items.clear();
    data?.items?.forEach((d) => this.items.push(this.createItemGroup(d)));
  }
}
