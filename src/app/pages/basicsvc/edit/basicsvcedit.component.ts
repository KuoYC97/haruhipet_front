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
import { InputSelectComponent } from '../../../shared/edit/forms/inputs/input-select/input-select';
import { formatAmount } from '../../../shared/pipes/amount/amount';
import { selectableOptions } from '../../../shared/utils/selectable-options';
import { LayoutComponent } from '../../../shared/layout/layout';
import { EditSuper } from '../../../core/super/edit/edit-super';
import { SpeciesEntity } from '../../../models/species.model';
import {
  BasicsvcEntity,
  BasicsvcPriceEntity,
  basicsvcFormGroup,
  basicsvcPriceFormGroup,
} from '../../../models/basicsvc.model';
import { SpeciesOptionsService } from '../../../core/services/species/species-options.service';

@Component({
  selector: 'app-basicsvcedit',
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
  templateUrl: './basicsvcedit.component.html',
  styleUrl: './basicsvcedit.component.scss',
})
export class BasicsvcEditComponent extends EditSuper<BasicsvcEntity> implements OnInit {
  private speciesSource = inject(SpeciesOptionsService);
  @ViewChild('priceDialogTemplate') priceDialog?: TemplateRef<unknown>;

  protected override statusSubject = '此基本服務';

  form = basicsvcFormGroup(this.fb);
  priceForm = basicsvcPriceFormGroup(this.fb);

  /** GraphQL `speciesOptions` 的原始結果（含停用），載入一次 */
  private allSpecies = signal<SpeciesEntity[]>([]);

  private speciesUid = this.controlSignal(this.form.controls.speciesUid);
  /** Dialog 正在編輯的毛質，供「啟用＋目前已選」的選項計算 */
  private editingCoatUid = this.controlSignal(this.priceForm.controls.coattypeUid);

  private currentSpecies = computed(() => this.allSpecies().find((s) => s.pk === this.speciesUid()) ?? null);

  /** 種類：啟用項目＋目前已選（僅新增模式的下拉會用到） */
  speciesOptions = computed(() => selectableOptions(this.allSpecies(), this.speciesUid()));
  /** 非新增模式以唯讀文字顯示種類名稱 */
  speciesName = computed(() => this.currentSpecies()?.name ?? '');

  /** 毛質下拉：所選種類的啟用毛質＋該列目前已選；種類已停用時只保留目前已選（species.md C-3） */
  coatOptions = computed(() => {
    const species = this.currentSpecies();
    const current = this.editingCoatUid();
    const coats = species?.coats ?? [];
    return selectableOptions(species?.status === 'ACTIVE' ? coats : coats.filter((c) => c.pk === current), current);
  });

  /** 毛質欄顯示名稱（含已停用的毛質）；種類資料一載入就產生新的欄位定義，Grid 才會重新格式化 */
  priceColDefs = computed<ColDef<BasicsvcPriceEntity>[]>(() => {
    const coats = this.currentSpecies()?.coats ?? [];
    return [
      {
        colId: 'coattypeUid',
        headerName: '毛質類型',
        valueGetter: (p: ValueGetterParams<BasicsvcPriceEntity>) =>
          coats.find((c) => c.pk === p.data?.coattypeUid)?.name ?? '',
        // 單欄排序（多欄排序會在欄名旁顯示 1、2）：毛質名稱相同時再比體重下限
        comparator: (a: string, b: string, nodeA, nodeB) =>
          a.localeCompare(b) || (nodeA.data?.weightMin ?? 0) - (nodeB.data?.weightMin ?? 0),
        sort: 'asc',
      },
      { field: 'weightMin', headerName: '體重下限(kg)' },
      { field: 'weightMax', headerName: '體重上限(kg)' },
      {
        field: 'price',
        headerName: '建議底價',
        type: 'rightAligned',
        valueFormatter: (p: ValueFormatterParams<BasicsvcPriceEntity, number>) => formatAmount(p.value),
      },
    ];
  });

  get prices(): FormArray {
    return this.form.get('prices') as FormArray;
  }

  createPriceGroup = (data?: BasicsvcPriceEntity) => basicsvcPriceFormGroup(this.fb, data);

  private openPriceDialog = this.createOpenDlg(() => this.priceDialog, this.priceForm);

  /** 尚未選種類時不能新增定價（毛質屬於種類） */
  openPriceDlg = (rowData?: BasicsvcPriceEntity) => {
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

    // 種類變更（僅新增模式可改）：已填的定價列毛質屬於原種類，一律清空
    this.form.controls.speciesUid.valueChanges
      .pipe(
        startWith(this.form.controls.speciesUid.value),
        distinctUntilChanged(),
        skip(1),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        if (!this.isSettingData) this.prices.clear();
      });
  }

  protected override setFormData(data: BasicsvcEntity): void {
    this.isSettingData = true;
    super.setFormData(data);
    this.prices.clear();
    data?.prices?.forEach((d) => this.prices.push(this.createPriceGroup(d)));
    this.isSettingData = false;
  }

  private controlSignal<T>(control: FormControl<T>) {
    return toSignal(control.valueChanges.pipe(startWith(control.value)), { initialValue: control.value });
  }
}
