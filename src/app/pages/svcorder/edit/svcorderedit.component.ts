import { ChangeDetectionStrategy, Component, OnInit, computed, effect, signal, untracked, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormArray,
  FormControl,
  FormRecord,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { ColDef, ValueFormatterParams } from 'ag-grid-community';
import { EMPTY, Observable, Subscription, distinctUntilChanged, finalize, map, of, scan, switchMap, tap } from 'rxjs';
import { EditSuper } from '../../../core/super/edit/edit-super';
import { EditBarComponent } from '../../../shared/edit/edit-bar/edit-bar';
import { EditDialogComponent } from '../../../shared/edit/edit-dialog/edit-dialog';
import { EditGridComponent } from '../../../shared/edit/edit-grid/edit-grid';
import { FormFieldComponent } from '../../../shared/edit/forms/form-field/form-field';
import {
  InputCheckboxComponent,
  CheckboxOption,
} from '../../../shared/edit/forms/inputs/input-checkbox/input-checkbox';
import { InputNumberComponent } from '../../../shared/edit/forms/inputs/input-number/input-number';
import { InputPopupComponent } from '../../../shared/edit/forms/inputs/input-popup/input-popup';
import { InputRadioComponent, RadioOption } from '../../../shared/edit/forms/inputs/input-radio/input-radio';
import { InputTextareaComponent } from '../../../shared/edit/forms/inputs/input-textarea/input-textarea';
import { LayoutComponent } from '../../../shared/layout/layout';
import { AmountPipe, formatAmount } from '../../../shared/pipes/amount/amount';
import { PetDialogComponent } from '../../../dialogs/pet-dialog/pet-dialog';
import { BasicsvcDialogComponent } from '../../../dialogs/basicsvc-dialog/basicsvc-dialog';
import { ExtrasvcDialogComponent } from '../../../dialogs/extrasvc-dialog/extrasvc-dialog';
import { PetQuickDialogComponent, QuickCreatedPet } from '../../../dialogs/pet-quick-dialog/pet-quick-dialog';
import {
  SvcorderCheckoutData,
  SvcorderCheckoutDialogComponent,
} from '../../../dialogs/svcorder-checkout-dialog/svcorder-checkout-dialog';
import { ExtrasvcUnit } from '../../../models/extrasvc.model';
import { StyleEntity } from '../../../models/style.model';
import {
  ITEM_TYPE_LABEL,
  ITEM_TYPE_ORDER,
  PAY_METHOD_LABEL,
  StyleSection,
  StyleSelection,
  SvcorderEntity,
  SvcorderItemEntity,
  SvcorderItemType,
  SvcorderPetRef,
  SvcorderStyleEntity,
  SvcorderSvcRef,
  calcAmounts,
  formatDateTime,
  fromStyleRows,
  itemUnitLabel,
  svcorderFormGroup,
  svcorderStatusLabel,
  toStyleRows,
  varietyFeeItem,
  visibleStyles,
} from '../../../models/svcorder.model';
import { Apollo, gql } from 'apollo-angular';

/** C-3 換毛孩時，物種不同要清空的明細類型 */
const SPECIES_BOUND_TYPES: SvcorderItemType[] = ['BASIC', 'EXTRA', 'VARIETYFEE'];

/** 全部造型部位（含停用，不分頁）與其選項（GraphQL `styleOptions`）；含停用，過濾見 `svcorder.model.ts` 的 `visibleStyles` */
const STYLE_OPTIONS_QUERY = gql`
  query StyleOptions {
    styleOptions {
      pk
      speciesUid
      name
      isMulti
      seq
      status
      items {
        pk
        name
        seq
        status
      }
    }
  }
`;

@Component({
  selector: 'app-svcorderedit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatIconModule,
    MatTabsModule,
    EditBarComponent,
    EditDialogComponent,
    EditGridComponent,
    FormFieldComponent,
    InputCheckboxComponent,
    InputNumberComponent,
    InputPopupComponent,
    InputRadioComponent,
    InputTextareaComponent,
    LayoutComponent,
    AmountPipe,
  ],
  templateUrl: './svcorderedit.component.html',
})
export class SvcorderEditComponent extends EditSuper<SvcorderEntity> implements OnInit {
  private apollo = inject(Apollo);
  form = svcorderFormGroup(this.fb);
  protected override titleField: keyof SvcorderEntity = 'svcorderId';

  petDialog = PetDialogComponent;
  basicsvcDialog = BasicsvcDialogComponent;
  extrasvcDialog = ExtrasvcDialogComponent;

  isNewOptions: RadioOption[] = [
    { label: '是', value: 'Y' },
    { label: '否', value: 'N' },
  ];
  /** 手動新增明細只限這三種（F-17）；品種加費、到府費由系統加入 */
  itemTypeOptions: RadioOption[] = (['BASIC', 'EXTRA', 'ADHOC'] as SvcorderItemType[]).map((value) => ({
    label: ITEM_TYPE_LABEL[value],
    value,
  }));

  override dialogForm = this.fb.group({
    pk: [null as string | null],
    // nonNullable：新增明細時 createOpenDlg 會 reset()，回到預設的基本服務
    itemType: new FormControl<SvcorderItemType>('BASIC', { nonNullable: true, validators: Validators.required }),
    basicsvc: [null as SvcorderSvcRef | null, Validators.required],
    basicsvcUid: [null as string | null],
    extrasvc: [null as SvcorderSvcRef | null],
    extrasvcUid: [null as string | null],
    varietyUid: [null as string | null],
    homevisitUid: [null as string | null],
    svcName: [null as string | null],
    price: [null as number | null, Validators.min(0)],
    qty: new FormControl<number>(1, { nonNullable: true, validators: [Validators.required, Validators.min(0.1)] }),
    unit: [null as ExtrasvcUnit | null],
    unitQty: [null as number | null],
  });

  itemColDefs: ColDef<SvcorderItemEntity>[] = [
    {
      field: 'itemType',
      headerName: '類型',
      sort: 'asc',
      comparator: (a: SvcorderItemType, b: SvcorderItemType) => ITEM_TYPE_ORDER.indexOf(a) - ITEM_TYPE_ORDER.indexOf(b),
      valueFormatter: (p: ValueFormatterParams<SvcorderItemEntity, SvcorderItemType>) =>
        p.value ? ITEM_TYPE_LABEL[p.value] : '',
    },
    { field: 'svcName', headerName: '名稱' },
    {
      field: 'price',
      headerName: '單價',
      type: 'rightAligned',
      valueFormatter: (p: ValueFormatterParams<SvcorderItemEntity, number | null>) =>
        p.value == null ? '未定價' : formatAmount(p.value),
    },
    { field: 'qty', headerName: '數量', type: 'rightAligned', maxWidth: 100 },
    {
      headerName: '小計',
      type: 'rightAligned',
      valueGetter: (p) => (p.data ? calcAmounts([p.data], 0).subtotals[0] : null),
      valueFormatter: (p) => (p.value == null ? '' : formatAmount(p.value)),
    },
  ];

  /** 表單任一變動時的完整值；用 getRawValue，檢視模式（整張停用）下 value 會排除停用欄位 */
  private formChanged = toSignal(this.form.valueChanges.pipe(scan((count) => count + 1, 0)), { initialValue: 0 });
  private raw = computed(() => {
    this.formChanged();
    return this.form.getRawValue();
  });
  status = computed(() => this.raw().status);
  statusLabel = computed(() => svcorderStatusLabel(this.raw().status, this.raw().notifyTime));
  isOpen = computed(() => this.raw().status === 'OPEN');
  isNotified = computed(() => !!this.raw().notifyTime);
  pet = computed(() => this.raw().pet);
  memberName = computed(() => this.raw().member?.name ?? '');
  appointmentLabel = computed(() => this.raw().appointment?.appointmentId ?? '現場');
  notifyTimeLabel = computed(() => formatDateTime(this.raw().notifyTime));
  payMethodLabel = computed(() => {
    const method = this.raw().payMethod;
    return method ? PAY_METHOD_LABEL[method] : '';
  });
  /** C-8：畫面即時金額；存檔後以後端 totalAmount 為準 */
  amounts = computed(() => calcAmounts(this.raw().items as SvcorderItemEntity[], this.raw().discount));
  /** C-2：已結帳、取消只可改備註與造型 */
  isLocked = computed(() => this.mode() !== 'a' && !this.isOpen());
  /** C-3：僅現場開的單在 OPEN 期間可換毛孩 */
  canChangePet = computed(() => this.mode() !== 'b' && this.isOpen() && !this.raw().appointmentUid);
  itemMode = computed(() => (this.mode() === 'b' || this.isLocked() ? 'b' : this.mode()));
  dialogItemType = toSignal(this.dialogForm.controls.itemType.valueChanges, {
    initialValue: this.dialogForm.controls.itemType.value,
  });
  /** D-2：明細 Dialog 數量旁的計價單位，讀表單裡的後端快照；固定價與非 EXTRA 為空字串 */
  dialogUnitLabel = toSignal(
    this.dialogForm.valueChanges.pipe(
      map(() => itemUnitLabel(this.dialogForm.controls.unit.value, this.dialogForm.controls.unitQty.value)),
    ),
    { initialValue: '' },
  );

  /** 造型：部位與選項來源（GraphQL `styleOptions`） */
  private styleList = signal<StyleEntity[]>([]);
  /** 載入或換毛孩時的已選選項；用來決定停用部位／選項是否顯示，勾選過程中不變動以免重建畫面 */
  private loadedStyleUids = signal<string[]>([]);
  styleSections = computed<StyleSection[]>(() =>
    visibleStyles(this.styleList(), this.pet()?.speciesUid ?? null, this.loadedStyleUids()),
  );
  /** 造型勾選：key 為部位 pk，依可見部位動態增減 */
  private petDefaultsSub?: Subscription;
  styleForm = new FormRecord<FormControl<string | string[] | null>>({});

  /** 載入資料期間為 true：patchValue 會觸發 valueChanges，這時不可執行使用者操作的連動 */
  private isSettingData = false;
  /** 開窗帶入既有列時為 true：此時不查建議價、不清空欄位 */
  private isPatchingDialog = false;
  /** 剛新增的明細類型；子表加入該列後依 C-6 判斷是否補品種加費 */
  private pendingAddType: SvcorderItemType | null = null;

  get items(): FormArray {
    return this.form.get('items') as FormArray;
  }

  override ngOnInit(): void {
    super.ngOnInit();

    effect(
      () => {
        this.isLocked();
        this.canChangePet();
        this.applyLock();
      },
      { injector: this.injector },
    );
    effect(
      () => {
        const sections = this.styleSections();
        const editable = this.mode() !== 'b';
        untracked(() => this.rebuildStyleForm(sections, editable));
      },
      { injector: this.injector },
    );

    this.apollo
      .query<{ styleOptions: StyleEntity[] }>({ query: STYLE_OPTIONS_QUERY, fetchPolicy: 'network-only' })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.styleList.set(res.data?.styleOptions ?? []),
        error: (err) => console.error('Style list error:', err),
      });

    this.watchPetChange();
    this.watchItems();
    this.watchDialog();
    // 停用部位的控制項為 disabled，valueChanges 不含它，改讀 getRawValue() 才不會拿掉已選的停用選項
    this.styleForm.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      if (this.isSettingData) return;
      const existing = this.form.controls.styles.value ?? [];
      this.form.controls.styles.setValue(toStyleRows(this.styleForm.getRawValue() as StyleSelection, existing));
    });
  }

  protected override setFormData(res: SvcorderEntity): void {
    this.isSettingData = true;
    this.items.clear({ emitEvent: false });
    for (const item of res?.items ?? []) this.items.push(this.createItemGroup(item), { emitEvent: false });
    super.setFormData(res);
    this.loadedStyleUids.set((res?.styles ?? []).map((s) => s.styleItemUid));
    this.isSettingData = false;
    this.applyLock();
  }

  createItemGroup = (item?: SvcorderItemEntity) =>
    this.fb.group({
      pk: [item?.pk ?? null],
      itemType: [item?.itemType ?? null, Validators.required],
      basicsvc: [item?.basicsvc ?? null],
      basicsvcUid: [item?.basicsvcUid ?? item?.basicsvc?.pk ?? null],
      extrasvc: [item?.extrasvc ?? null],
      extrasvcUid: [item?.extrasvcUid ?? item?.extrasvc?.pk ?? null],
      varietyUid: [item?.varietyUid ?? null],
      homevisitUid: [item?.homevisitUid ?? null],
      svcName: [item?.svcName ?? null],
      price: [item?.price ?? null],
      qty: [item?.qty ?? 1],
      unit: [item?.unit ?? null],
      unitQty: [item?.unitQty ?? null],
    });

  /** 子表開窗：鎖定時不開；未選毛孩時提示；帶入既有列期間不觸發建議價與清空 */
  openItemDlg = (rowData?: unknown) => {
    if (this.isLocked()) return of(null);
    if (!this.pet()) {
      this.showConfirm('請先選擇毛孩', false);
      return of(null);
    }
    this.isPatchingDialog = true;
    const closed = this.openDlg(rowData);
    this.isPatchingDialog = false;
    if (rowData) return closed;
    return closed.pipe(tap((res: SvcorderItemEntity | null) => (this.pendingAddType = res?.itemType ?? null)));
  };

  openQuickCreate(): void {
    this.dialog
      .open(PetQuickDialogComponent, { width: '560px', maxWidth: '95vw', panelClass: 'k-dialog-panel' })
      .afterClosed()
      .subscribe((pet?: QuickCreatedPet) => {
        if (pet) this.form.controls.pet.setValue(pet as SvcorderPetRef);
      });
  }

  notify(): void {
    this.confirmAndRun('確定要通知取件嗎？', () =>
      this.apiService.post<SvcorderEntity>('svcorder/notify', { pk: this.pk(), ver: this.form.getRawValue().ver }),
    ).subscribe({
      next: (res) => this.setFormData(res),
      error: (err) => {
        console.error('Notify error:', err);
        this.loadData(this.pk());
      },
    });
  }

  cancelOrder(): void {
    this.confirmAndRun('確定要取消訂單嗎？', () =>
      this.apiService.post<SvcorderEntity>('svcorder/status', {
        pk: this.pk(),
        status: 'CANCELLED',
        ver: this.form.getRawValue().ver,
      }),
    ).subscribe({
      next: (res) => this.setFormData(res),
      error: (err) => {
        console.error('Cancel order error:', err);
        this.loadData(this.pk());
      },
    });
  }

  checkout(): void {
    const order = this.form.getRawValue();
    const data: SvcorderCheckoutData = { pk: this.pk(), ver: order.ver, totalAmount: order.totalAmount ?? 0 };
    this.dialog
      .open(SvcorderCheckoutDialogComponent, { width: '480px', maxWidth: '95vw', panelClass: 'k-dialog-panel', data })
      .afterClosed()
      .subscribe((res?: SvcorderEntity) => {
        if (res) this.setFormData(res);
      });
  }

  /** 鎖定 isSubmitting → 確認框 → 確定才執行 request */
  private confirmAndRun<R>(message: string, request: () => Observable<R>): Observable<R> {
    if (this.isSubmitting()) return EMPTY;
    this.isSubmitting.set(true);
    return this.showConfirm(message)
      .afterClosed()
      .pipe(
        switchMap((ok) => (ok ? request() : EMPTY)),
        finalize(() => this.isSubmitting.set(false)),
      );
  }

  /** C-2：編輯模式下已結帳、取消只開放 rmk 與造型；C-3：有來源預約時毛孩唯讀 */
  private applyLock(): void {
    if (this.mode() === 'b') return;
    if (this.isLocked()) {
      for (const [name, control] of Object.entries(this.form.controls)) {
        if (name !== 'rmk' && name !== 'styles') control.disable({ emitEvent: false });
      }
    }
    const pet = this.form.controls.pet;
    if (!this.canChangePet()) {
      pet.disable({ emitEvent: false });
    } else if (!this.isLocked()) {
      // 新增模式在 /create 回來前狀態為空，曾被停用；可換時恢復
      pet.enable({ emitEvent: false });
    }
  }

  /** C-3：換毛孩（含新增模式首次選毛孩）時以 GET /svcorder/create?petUid 帶出飼主、新客、造型；物種不同清空相關明細 */
  private watchPetChange(): void {
    const { pet, petUid } = this.form.controls;
    let previous = pet.value;
    pet.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => {
      // enable()／disable() 會以相同的值重發 valueChanges，只在換成另一隻毛孩時處理
      const changed = (value?.pk ?? null) !== (previous?.pk ?? null);
      if (changed && !this.isSettingData) {
        petUid.setValue(value?.pk ?? null);
        const previousSpecies = previous?.speciesUid ?? null;
        if (previousSpecies && value?.speciesUid !== previousSpecies) this.removeItems(SPECIES_BOUND_TYPES);
        if (value?.pk) this.loadPetDefaults(value.pk);
      }
      previous = value;
    });

    // 後端欄位錯誤標在 petUid（存檔欄位），畫面上只有 pet 欄位，轉標到 pet 才會顯示紅框與訊息
    petUid.statusChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      const message: unknown = petUid.errors?.['server'];
      if (typeof message === 'string') {
        pet.setErrors({ server: message });
        pet.markAsTouched();
      }
    });
  }

  private loadPetDefaults(petUid: string): void {
    // 快速連續換毛孩時取消前一筆請求，避免較慢回來的舊回應蓋掉新毛孩的預設值
    this.petDefaultsSub?.unsubscribe();
    this.petDefaultsSub = this.apiService
      .get<SvcorderEntity>('svcorder/create', { params: { petUid } })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (defaults) => {
          this.isSettingData = true;
          this.form.patchValue({
            pet: defaults.pet ?? null,
            member: defaults.member ?? null,
            memberUid: defaults.memberUid ?? null,
            isNew: defaults.isNew,
            styles: defaults.styles ?? [],
          });
          this.loadedStyleUids.set((defaults.styles ?? []).map((s) => s.styleItemUid));
          this.isSettingData = false;
        },
        error: (err) => console.error('Pet defaults error:', err),
      });
  }

  private removeItems(types: SvcorderItemType[]): void {
    for (let i = this.items.length - 1; i >= 0; i--) {
      if (types.includes(this.items.at(i).value.itemType)) this.items.removeAt(i);
    }
  }

  /** 明細變動：C-6 新增基本服務後補品種加費；折扣上限（明細合計）隨之重新驗證 */
  private watchItems(): void {
    this.items.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      const added = this.pendingAddType;
      if (added) {
        this.pendingAddType = null;
        const fee = varietyFeeItem(this.items.getRawValue(), added, this.pet());
        if (fee) this.items.push(this.createItemGroup(fee));
      }
      this.form.controls.discount.updateValueAndValidity({ emitEvent: false });
    });
    this.form.controls.discount.addValidators((control: AbstractControl): ValidationErrors | null => {
      const discount = control.value as number | null;
      const itemTotal = calcAmounts(this.items.getRawValue(), 0).itemTotal;
      // 借用 server key：app-form-field 只顯示 server 錯誤的文字；hasClientErrors 會重跑本 validator，存檔前仍會擋下
      return discount != null && discount > itemTotal ? { server: '折扣不得大於明細合計' } : null;
    });
  }

  /** 明細 Dialog：類型切換清空服務、名稱、單價；選定服務帶入名稱並查建議價（C-4）；依類型決定必填 */
  private watchDialog(): void {
    const { itemType, basicsvc, basicsvcUid, extrasvc, extrasvcUid, svcName } = this.dialogForm.controls;
    itemType.valueChanges.pipe(distinctUntilChanged(), takeUntilDestroyed(this.destroyRef)).subscribe((type) => {
      basicsvc.setValidators(type === 'BASIC' ? Validators.required : null);
      extrasvc.setValidators(type === 'EXTRA' ? Validators.required : null);
      svcName.setValidators(type === 'ADHOC' ? [Validators.required, Validators.maxLength(100)] : null);
      this.dialogForm.patchValue({
        basicsvc: null,
        basicsvcUid: null,
        extrasvc: null,
        extrasvcUid: null,
        svcName: null,
        price: null,
        unit: null,
        unitQty: null,
      });
    });
    basicsvc.valueChanges
      .pipe(
        distinctUntilChanged((a, b) => a?.pk === b?.pk),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((svc) => {
        basicsvcUid.setValue(svc?.pk ?? null, { emitEvent: false });
        this.applyServicePick('BASIC', svc);
      });
    extrasvc.valueChanges
      .pipe(
        distinctUntilChanged((a, b) => a?.pk === b?.pk),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((svc) => {
        extrasvcUid.setValue(svc?.pk ?? null, { emitEvent: false });
        this.applyServicePick('EXTRA', svc);
      });
  }

  private applyServicePick(itemType: 'BASIC' | 'EXTRA', svc: SvcorderSvcRef | null): void {
    if (this.isPatchingDialog || !svc) return;
    this.dialogForm.controls.svcName.setValue(svc.name);
    const petUid = this.form.controls.petUid.value;
    if (!petUid) return;
    this.apiService
      .get<{ price: number | null; unit?: ExtrasvcUnit | null; unitQty?: number | null }>('svcorder/suggestprice', {
        params: { petUid, itemType, svcUid: svc.pk },
      })
      .subscribe({
        next: (res) => {
          this.dialogForm.controls.price.setValue(res?.price ?? null);
          this.dialogForm.patchValue({ unit: res?.unit ?? null, unitQty: res?.unitQty ?? null });
        },
        error: (err) => console.error('Suggest price error:', err),
      });
  }

  /** 依目前可見的部位重建造型勾選表單；不發 valueChanges，避免回寫 styles */
  private rebuildStyleForm(sections: StyleSection[], editable: boolean): void {
    this.isSettingData = true;
    for (const name of Object.keys(this.styleForm.controls)) this.styleForm.removeControl(name, { emitEvent: false });
    const selection = fromStyleRows((this.form.controls.styles.value ?? []) as SvcorderStyleEntity[], sections);
    for (const { key, style } of sections) {
      const control = new FormControl<string | string[] | null>(selection[key] ?? null);
      if (!editable || style.status !== 'ACTIVE') control.disable({ emitEvent: false });
      this.styleForm.addControl(key, control, { emitEvent: false });
    }
    this.isSettingData = false;
  }

  itemTypeLabel(type: SvcorderItemType | null): string {
    return type ? ITEM_TYPE_LABEL[type] : '';
  }

  styleOptions(section: StyleSection): CheckboxOption[] {
    return section.items.filter((i) => !!i.pk).map((i) => ({ label: i.name, value: i.pk as string }));
  }
}
