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
import { FormArray, FormControl, ReactiveFormsModule } from '@angular/forms';
import { distinctUntilChanged, of, skip, startWith } from 'rxjs';
import { ColDef, ValueFormatterParams, ValueGetterParams } from 'ag-grid-community';
import { MatDialogModule } from '@angular/material/dialog';
import { MatTabsModule } from '@angular/material/tabs';
import { EditBarComponent } from '../../../shared/edit/edit-bar/edit-bar';
import { FormFieldComponent } from '../../../shared/edit/forms/form-field/form-field';
import { EditGridComponent } from '../../../shared/edit/edit-grid/edit-grid';
import { EditDialogComponent } from '../../../shared/edit/edit-dialog/edit-dialog';
import { InputNumberComponent } from '../../../shared/edit/forms/inputs/input-number/input-number';
import { InputSelectComponent, SelectOption } from '../../../shared/edit/forms/inputs/input-select/input-select';
import { formatAmount } from '../../../shared/pipes/amount/amount';
import { selectableOptions } from '../../../shared/utils/selectable-options';
import { LayoutComponent } from '../../../shared/layout/layout';
import { EditSuper } from '../../../core/super/edit/edit-super';
import { SpeciesEntity } from '../../../models/species.model';
import {
  EXTRASVC_UNIT_LABELS,
  ExtrasvcEntity,
  ExtrasvcPriceEntity,
  ExtrasvcUnit,
  extrasvcFormGroup,
  extrasvcPriceFormGroup,
} from '../../../models/extrasvc.model';
import { SpeciesOptionsService } from '../../../core/services/species/species-options.service';

@Component({
  selector: 'app-extrasvcedit',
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
    MatDialogModule,
    MatTabsModule,
    LayoutComponent,
  ],
  templateUrl: './extrasvcedit.component.html',
  styleUrl: './extrasvcedit.component.scss',
})
export class ExtrasvcEditComponent extends EditSuper<ExtrasvcEntity> implements OnInit {
  private speciesSource = inject(SpeciesOptionsService);
  @ViewChild('priceDialogTemplate') priceDialog?: TemplateRef<unknown>;

  protected override statusSubject = '此加價服務';

  form = extrasvcFormGroup(this.fb);
  priceForm = extrasvcPriceFormGroup(this.fb);

  unitOptions: SelectOption[] = (Object.keys(EXTRASVC_UNIT_LABELS) as ExtrasvcUnit[]).map((u) => ({
    label: EXTRASVC_UNIT_LABELS[u],
    value: u,
  }));

  /** GraphQL `speciesOptions` 的原始結果（含停用），載入一次 */
  private allSpecies = signal<SpeciesEntity[]>([]);

  private speciesUid = this.controlSignal(this.form.controls.speciesUid);
  /** Dialog 正在編輯的體型、毛質，供「啟用＋目前已選」的選項計算 */
  private editingSizeUid = this.controlSignal(this.priceForm.controls.sizeUid);
  private editingCoatUid = this.controlSignal(this.priceForm.controls.coattypeUid);

  private currentSpecies = computed(() => this.allSpecies().find((s) => s.pk === this.speciesUid()) ?? null);

  /** 種類：啟用項目＋目前已選（僅新增模式的下拉會用到） */
  speciesOptions = computed(() => selectableOptions(this.allSpecies(), this.speciesUid()));
  /** 非新增模式以唯讀文字顯示種類名稱 */
  speciesName = computed(() => this.currentSpecies()?.name ?? '');

  /** 體型、毛質下拉：所選種類的啟用項目＋該列目前已選；種類已停用時只保留目前已選（species.md C-3） */
  sizeOptions = computed(() => this.optionsOf(this.currentSpecies()?.sizes, this.editingSizeUid()));
  coatOptions = computed(() => this.optionsOf(this.currentSpecies()?.coats, this.editingCoatUid()));

  /** 所選種類沒有可選的體型時隱藏體型欄 */
  showSize = computed(() => this.sizeOptions().length > 0);

  /** 體型、毛質欄顯示名稱（含已停用）；種類資料一載入就產生新的欄位定義，Grid 才會重新格式化 */
  priceColDefs = computed<ColDef<ExtrasvcPriceEntity>[]>(() => {
    const sizes = this.currentSpecies()?.sizes ?? [];
    const coats = this.currentSpecies()?.coats ?? [];
    const sizeName = (pk?: string | null) => sizes.find((s) => s.pk === pk)?.name ?? '';
    const coatName = (pk?: string | null) => coats.find((c) => c.pk === pk)?.name ?? '';
    const sizeWeight = (pk?: string | null) => sizes.find((s) => s.pk === pk)?.weightMin ?? -1;
    return [
      {
        colId: 'sizeUid',
        headerName: '體型',
        valueGetter: (p: ValueGetterParams<ExtrasvcPriceEntity>) => sizeName(p.data?.sizeUid),
        // 單欄排序（多欄排序會在欄名旁顯示 1、2）：依體型的體重下限，再依毛質名稱
        comparator: (_a: string, _b: string, nodeA, nodeB) =>
          sizeWeight(nodeA.data?.sizeUid) - sizeWeight(nodeB.data?.sizeUid) ||
          coatName(nodeA.data?.coattypeUid).localeCompare(coatName(nodeB.data?.coattypeUid)),
        sort: 'asc',
      },
      {
        colId: 'coattypeUid',
        headerName: '毛質類型',
        valueGetter: (p: ValueGetterParams<ExtrasvcPriceEntity>) => coatName(p.data?.coattypeUid),
      },
      {
        field: 'unit',
        headerName: '計價單位',
        valueFormatter: (p: ValueFormatterParams<ExtrasvcPriceEntity, ExtrasvcUnit | null | undefined>) =>
          p.value ? EXTRASVC_UNIT_LABELS[p.value] : '',
      },
      { field: 'unitQty', headerName: '單位量' },
      {
        field: 'price',
        headerName: '建議底價',
        type: 'rightAligned',
        valueFormatter: (p: ValueFormatterParams<ExtrasvcPriceEntity, number>) => formatAmount(p.value),
      },
    ];
  });

  get prices(): FormArray {
    return this.form.get('prices') as FormArray;
  }

  createPriceGroup = (data?: ExtrasvcPriceEntity) => extrasvcPriceFormGroup(this.fb, data);

  private openPriceDialog = this.createOpenDlg(() => this.priceDialog, this.priceForm);

  /** 尚未選種類時不能新增定價（體型、毛質屬於種類） */
  openPriceDlg = (rowData?: ExtrasvcPriceEntity) => {
    if (!this.form.controls.speciesUid.value) {
      this.showConfirm('請先選擇適用種類', false);
      return of(null);
    }
    return this.openPriceDialog(rowData);
  };

  /** 載入資料期間為 true：patchValue 會觸發 valueChanges，這時不可執行使用者操作的連動 */
  private isSettingData = false;

  override ngOnInit(): void {
    super.ngOnInit();

    this.speciesSource
      .all()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.allSpecies.set(res),
        error: (err) => console.error('Species list error:', err),
      });

    // 種類變更（僅新增模式可改）：已填的定價列體型、毛質屬於原種類，一律清空
    this.changes(this.form.controls.speciesUid).subscribe(() => {
      if (!this.isSettingData) this.prices.clear();
    });

    // 清空計價單位時一併清空單位量
    this.changes(this.priceForm.controls.unit).subscribe((unit) => {
      if (!unit) this.priceForm.patchValue({ unitQty: null });
    });
  }

  protected override setFormData(data: ExtrasvcEntity): void {
    this.isSettingData = true;
    super.setFormData(data);
    this.prices.clear();
    data?.prices?.forEach((d) => this.prices.push(this.createPriceGroup(d)));
    this.isSettingData = false;
  }

  private optionsOf(items: { pk?: string; name: string; status: string }[] | undefined, current: string | null) {
    const list = items ?? [];
    const usable = this.currentSpecies()?.status === 'ACTIVE' ? list : list.filter((i) => i.pk === current);
    return selectableOptions(usable, current);
  }

  /** 只在值真的改變時才通知；enable()/disable() 會重發相同的值，不算變更 */
  private changes<T>(control: FormControl<T>) {
    return control.valueChanges.pipe(
      startWith(control.value),
      distinctUntilChanged(),
      skip(1),
      takeUntilDestroyed(this.destroyRef),
    );
  }

  private controlSignal<T>(control: FormControl<T>) {
    return toSignal(control.valueChanges.pipe(startWith(control.value)), { initialValue: control.value });
  }
}
