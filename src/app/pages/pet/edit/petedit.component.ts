import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { distinctUntilChanged, skip, startWith } from 'rxjs';
import { EditBarComponent } from '../../../shared/edit/edit-bar/edit-bar';
import { FormFieldComponent } from '../../../shared/edit/forms/form-field/form-field';
import { LayoutComponent } from '../../../shared/layout/layout';
import { EditSuper } from '../../../core/super/edit/edit-super';
import { PetEntity, petFormGroup } from '../../../models/pet.model';
import { SpeciesEntity } from '../../../models/species.model';
import { selectableOptions } from '../../../shared/utils/selectable-options';
import { pickSize } from './pet-size';
import { InputDateComponent } from '../../../shared/edit/forms/inputs/input-date/input-date';
import { InputNumberComponent } from '../../../shared/edit/forms/inputs/input-number/input-number';
import { InputSelectComponent } from '../../../shared/edit/forms/inputs/input-select/input-select';
import { InputPopupComponent } from '../../../shared/edit/forms/inputs/input-popup/input-popup';
import { InputTextareaComponent } from '../../../shared/edit/forms/inputs/input-textarea/input-textarea';
import { InputRadioComponent, RadioOption } from '../../../shared/edit/forms/inputs/input-radio/input-radio';
import { MemberDialogComponent } from '../../../dialogs/member-dialog/member-dialog';
import { MatTabsModule } from '@angular/material/tabs';
import { ColDef, ValueFormatterParams } from 'ag-grid-community';
import { Apollo } from 'apollo-angular';
import { graphQlList, graphQlPageFetcher, serverSortableColDefs } from '../../../core/services/graphql/graphql-page';
import { SvcorderRow, formatDate, svcorderHistoryArgs, svcorderStatusLabel } from '../../../models/svcorder.model';
import { formatAmount } from '../../../shared/pipes/amount/amount';
import { QueryGridComponent } from '../../../shared/query/query-grid/query-grid';
import { SpeciesOptionsService } from '../../../core/services/species/species-options.service';

@Component({
  selector: 'app-petedit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    FormFieldComponent,
    EditBarComponent,
    LayoutComponent,
    InputDateComponent,
    InputNumberComponent,
    InputPopupComponent,
    InputSelectComponent,
    InputTextareaComponent,
    InputRadioComponent,
    MatTabsModule,
    QueryGridComponent,
  ],
  templateUrl: './petedit.component.html',
  styleUrl: './petedit.component.scss',
})
export class PetEditComponent extends EditSuper<PetEntity> implements OnInit {
  private speciesSource = inject(SpeciesOptionsService);
  protected override statusSubject = '此毛孩';

  form = petFormGroup(this.fb);

  private apollo = inject(Apollo);

  /** 「美容紀錄」頁籤查詢的毛孩；新增模式不查詢。字串相同時不重新通知，切換檢視／編輯模式不會重查 */
  private historyPk = computed(() => (this.mode() === 'a' ? null : this.pk()));

  /** 服務訂單列表（GraphQL `svcorders`）。參數規則見後端 repo `docs/contracts/api-conventions.md` §5「列表查詢」。 */
  private orderListConfig = graphQlList({
    field: 'svcorders',
    fields:
      'pk svcorderId orderDate status notifyTime totalAmount createTime isNew payMethod appointment { pk appointmentId } pet { pk name } member { pk name }',
    sortable: [
      'status',
      'orderDate',
      'createTime',
      'svcorderId',
      'totalAmount',
      'appointment.appointmentId',
      'pet.name',
    ],
  });

  /** 「美容紀錄」頁籤：本毛孩的訂單，不含取消（C-10），預設依服務日期由新到舊 */
  orderFetcher = computed(() => {
    const pk = this.historyPk();
    return pk
      ? graphQlPageFetcher<SvcorderRow>(this.apollo, this.orderListConfig, svcorderHistoryArgs('petUid', pk))
      : undefined;
  });

  orderColDefs: ColDef<SvcorderRow>[] = serverSortableColDefs<SvcorderRow>(
    [
      {
        field: 'status',
        headerName: '狀態',
        valueFormatter: (p: ValueFormatterParams<SvcorderRow>) =>
          svcorderStatusLabel(p.data?.status, p.data?.notifyTime),
      },
      {
        field: 'orderDate',
        headerName: '服務日期',
        sort: 'desc',
        valueFormatter: (p: ValueFormatterParams<SvcorderRow, string>) => formatDate(p.value),
      },
      { field: 'svcorderId', headerName: '訂單編號' },
      {
        field: 'appointment.appointmentId',
        headerName: '來源預約',
        valueFormatter: (p: ValueFormatterParams<SvcorderRow, string>) => p.value || '現場',
      },
      {
        field: 'totalAmount',
        headerName: '應收總額',
        type: 'rightAligned',
        valueFormatter: (p: ValueFormatterParams<SvcorderRow, number>) => formatAmount(p.value),
      },
    ],
    this.orderListConfig.sortable,
  );

  /** C-11：雙擊開啟訂單編輯頁（檢視模式） */
  openOrder(row: SvcorderRow) {
    this.tabService.openEditTab(`/svcorder/${row.pk}`, `訂單查詢(${row.svcorderId})`);
  }
  memberDialog = MemberDialogComponent;
  /** 生日不得大於今日 */
  today = new Date();

  sexOptions: RadioOption[] = [
    { label: '男生', value: 'M' },
    { label: '女生', value: 'F' },
  ];
  yesNoOptions: RadioOption[] = [
    { label: '是', value: 'Y' },
    { label: '否', value: 'N' },
  ];

  /** GraphQL `speciesOptions` 的原始結果（含停用），載入一次 */
  private allSpecies = signal<SpeciesEntity[]>([]);

  // 表單值轉成 Signal，下面的 computed 才會隨輸入重算
  private speciesUid = this.controlSignal(this.form.controls.speciesUid);
  private varietyUid = this.controlSignal(this.form.controls.varietyUid);
  private coattypeUid = this.controlSignal(this.form.controls.coattypeUid);
  private sizeUid = this.controlSignal(this.form.controls.sizeUid);
  private kilogram = this.controlSignal(this.form.controls.kilogram);
  private isWafer = this.controlSignal(this.form.controls.isWafer);
  private birthday = this.controlSignal(this.form.controls.birthday);

  private currentSpecies = computed(() => this.allSpecies().find((s) => s.pk === this.speciesUid()) ?? null);

  /** 物種：啟用項目＋目前已選（僅新增模式的下拉會用到） */
  speciesOptions = computed(() => selectableOptions(this.allSpecies(), this.speciesUid()));
  /** 非新增模式以唯讀文字顯示物種名稱 */
  speciesName = computed(() => this.currentSpecies()?.name ?? '');

  varietyOptions = computed(() =>
    selectableOptions(this.usable(this.currentSpecies()?.varieties, this.varietyUid()), this.varietyUid()),
  );
  coatOptions = computed(() =>
    selectableOptions(this.usable(this.currentSpecies()?.coats, this.coattypeUid()), this.coattypeUid()),
  );

  /** 可用於判定體型的列：物種已停用時底下一律不可選（species.md C-3） */
  private usableSizes = computed(() => {
    const species = this.currentSpecies();
    return species?.status === 'ACTIVE' ? (species.sizes ?? []) : [];
  });

  /** 體型欄位：體重空白或該物種沒有啟用的體型時隱藏 */
  showSize = computed(() => this.kilogram() !== null && pickSize(this.usableSizes(), this.kilogram()) !== null);
  /** 顯示已存的 sizeUid 對應名稱（含已停用的體型） */
  sizeName = computed(() => this.currentSpecies()?.sizes?.find((s) => s.pk === this.sizeUid())?.name ?? '');

  /** 晶片號碼只在「是否植入晶片」為是時顯示 */
  showMicrochipno = computed(() => this.isWafer() === 'Y');
  /** 依生日算出的年紀文字 */
  ageText = computed(() => this.formatAge(this.birthday()));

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

    // 物種變更（僅新增模式可改）：清空依物種而定的欄位，再依現有體重重判體型
    this.changes(this.form.controls.speciesUid).subscribe(() => {
      if (this.isSettingData) return;
      this.form.patchValue({ varietyUid: null, coattypeUid: null });
      this.updateSize();
    });

    // 體重變更：重新判定體型
    this.changes(this.form.controls.kilogram).subscribe(() => {
      if (!this.isSettingData) this.updateSize();
    });

    // 選品種：帶出建議毛質，可改不強制；該毛質已停用或沒有建議時不動現有毛質
    this.changes(this.form.controls.varietyUid).subscribe((pk) => {
      if (this.isSettingData) return;
      const species = this.currentSpecies();
      const suggested = species?.varieties?.find((v) => v.pk === pk)?.coattypeUid;
      const coatActive = species?.coats?.some((c) => c.pk === suggested && c.status === 'ACTIVE');
      if (suggested && coatActive) this.form.patchValue({ coattypeUid: suggested });
    });

    // 改為「否」：自動清空晶片號碼
    this.changes(this.form.controls.isWafer).subscribe((value) => {
      if (!this.isSettingData && value !== 'Y') this.form.patchValue({ microchipNo: null });
    });
  }

  protected override setFormData(res: PetEntity): void {
    this.isSettingData = true;
    super.setFormData(res);
    this.isSettingData = false;
  }

  private updateSize(): void {
    const size = pickSize(this.usableSizes(), this.form.controls.kilogram.value);
    this.form.patchValue({ sizeUid: size?.pk ?? null });
  }

  /** 物種已停用時，底下項目一律不可選，只保留目前已選的那一項（species.md C-3） */
  private usable<T extends { pk?: string }>(items: T[] | undefined, currentPk: string | null): T[] {
    const list = items ?? [];
    return this.currentSpecies()?.status === 'ACTIVE' ? list : list.filter((i) => i.pk === currentPk);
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

  private formatAge(birthday: string | null): string {
    if (!birthday) return '';
    const date = new Date(birthday);
    const today = new Date();
    let years = today.getFullYear() - date.getFullYear();
    let months = today.getMonth() - date.getMonth();
    if (today.getDate() < date.getDate()) months--;
    if (months < 0) {
      years--;
      months += 12;
    }
    years = Math.max(years, 0);
    months = Math.max(months, 0);
    return years === 0 ? `約${months}個月大` : `約${years}歲${months}個月大`;
  }
}
