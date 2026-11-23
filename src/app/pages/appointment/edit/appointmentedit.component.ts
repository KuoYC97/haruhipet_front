import { ChangeDetectionStrategy, Component, OnInit, computed, effect, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormArray, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { ColDef, ValueFormatterParams } from 'ag-grid-community';
import { EMPTY, Observable, finalize, of, scan, switchMap } from 'rxjs';
import { EditSuper } from '../../../core/super/edit/edit-super';
import { EditBarComponent } from '../../../shared/edit/edit-bar/edit-bar';
import { EditDialogComponent } from '../../../shared/edit/edit-dialog/edit-dialog';
import { EditGridComponent } from '../../../shared/edit/edit-grid/edit-grid';
import { FormFieldComponent } from '../../../shared/edit/forms/form-field/form-field';
import { InputDateComponent } from '../../../shared/edit/forms/inputs/input-date/input-date';
import { InputNumberComponent } from '../../../shared/edit/forms/inputs/input-number/input-number';
import { InputPopupComponent } from '../../../shared/edit/forms/inputs/input-popup/input-popup';
import { InputRadioComponent, RadioOption } from '../../../shared/edit/forms/inputs/input-radio/input-radio';
import { InputTextareaComponent } from '../../../shared/edit/forms/inputs/input-textarea/input-textarea';
import { InputTimeComponent } from '../../../shared/edit/forms/inputs/input-time/input-time';
import { LayoutComponent } from '../../../shared/layout/layout';
import { PetDialogComponent } from '../../../dialogs/pet-dialog/pet-dialog';
import { BasicsvcDialogComponent } from '../../../dialogs/basicsvc-dialog/basicsvc-dialog';
import { ExtrasvcDialogComponent } from '../../../dialogs/extrasvc-dialog/extrasvc-dialog';
import { PetQuickDialogComponent, QuickCreatedPet } from '../../../dialogs/pet-quick-dialog/pet-quick-dialog';
import { MemberEntity } from '../../../models/member.model';
import {
  APPOINTMENT_STATUS_LABEL,
  AppointmentEntity,
  AppointmentItemEntity,
  AppointmentPetRef,
  AppointmentStatus,
  AppointmentSvcRef,
  AppointmentSvcType,
  SVC_TYPE_LABEL,
  appointmentFormGroup,
  findOverlaps,
  itemSvcName,
} from '../../../models/appointment.model';
import { todayString } from '../../../shared/utils/date';
import { AppointmentDayService } from '../../../core/services/appointment/appointment-day.service';

/** `POST /svcorder/fromappointment` 回傳中本頁用到的欄位 */
interface OpenedOrder {
  pk: string;
  svcorderId: string;
}

@Component({
  selector: 'app-appointmentedit',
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
    InputDateComponent,
    InputNumberComponent,
    InputPopupComponent,
    InputRadioComponent,
    InputTextareaComponent,
    InputTimeComponent,
    LayoutComponent,
  ],
  templateUrl: './appointmentedit.component.html',
})
export class AppointmentEditComponent extends EditSuper<AppointmentEntity> implements OnInit {
  private appointmentDay = inject(AppointmentDayService);

  form = appointmentFormGroup(this.fb);
  protected override titleField: keyof AppointmentEntity = 'appointmentId';

  petDialog = PetDialogComponent;
  basicsvcDialog = BasicsvcDialogComponent;
  extrasvcDialog = ExtrasvcDialogComponent;

  svcPlaceOptions: RadioOption[] = [
    { label: '到店', value: 'S' },
    { label: '到府', value: 'H' },
  ];
  svcTypeOptions: RadioOption[] = [
    { label: '基本服務', value: 'BASIC' },
    { label: '加價服務', value: 'EXTRA' },
  ];

  override dialogForm = this.fb.group({
    pk: [null as string | null],
    // nonNullable：新增明細時 createOpenDlg 會 reset()，回到預設的基本服務而非空白
    svcType: new FormControl<AppointmentSvcType>('BASIC', { nonNullable: true, validators: Validators.required }),
    basicsvc: [null as AppointmentSvcRef | null],
    basicsvcUid: [null as string | null],
    extrasvc: [null as AppointmentSvcRef | null],
    extrasvcUid: [null as string | null],
  });

  itemColDefs: ColDef<AppointmentItemEntity>[] = [
    {
      field: 'svcType',
      headerName: '類型',
      sort: 'asc',
      valueFormatter: (p: ValueFormatterParams<AppointmentItemEntity, AppointmentSvcType>) =>
        p.value ? SVC_TYPE_LABEL[p.value] : '',
    },
    { headerName: '服務名稱', valueGetter: (p) => (p.data ? itemSvcName(p.data) : '') },
  ];

  /** 表單任一變動時的完整值；用 getRawValue，檢視模式（整張停用）下 value 會排除停用欄位 */
  private formChanged = toSignal(this.form.valueChanges.pipe(scan((count) => count + 1, 0)), { initialValue: 0 });
  private raw = computed(() => {
    this.formChanged();
    return this.form.getRawValue();
  });
  status = computed(() => this.raw().status);
  statusLabel = computed(() => {
    const status = this.status();
    return status ? APPOINTMENT_STATUS_LABEL[status] : '';
  });
  pet = computed(() => this.raw().pet);
  memberName = computed(() => this.pet()?.member?.name ?? '');
  isHomeVisit = computed(() => this.raw().svcPlace === 'H');
  dialogSvcType = toSignal(this.dialogForm.controls.svcType.valueChanges, {
    initialValue: this.dialogForm.controls.svcType.value,
  });
  /** C-2：非 BOOKED 只可改備註 */
  isLocked = computed(() => this.mode() !== 'a' && this.status() !== 'BOOKED');
  /** 子表 Grid 的模式：檢視或鎖定時不顯示新增／刪除 */
  itemMode = computed(() => (this.mode() === 'b' || this.isLocked() ? 'b' : this.mode()));
  canRestore = computed(() => {
    const date = this.raw().apptDate;
    return !!date && date >= todayString();
  });

  /** 載入資料期間為 true：patchValue 會觸發 valueChanges，這時不可執行使用者操作的連動 */
  private isSettingData = false;

  get items(): FormArray {
    return this.form.get('items') as FormArray;
  }

  override ngOnInit(): void {
    super.ngOnInit();

    // C-2：EditSuper 依 mode 啟停整張表單後再套用鎖定
    effect(
      () => {
        this.isLocked();
        this.applyLock();
      },
      { injector: this.injector },
    );

    this.watchPetChange();
    this.watchSvcPlaceChange();
    this.watchDialogSvc();
  }

  protected override setFormData(res: AppointmentEntity): void {
    this.isSettingData = true;
    this.items.clear({ emitEvent: false });
    for (const item of res?.items ?? []) this.items.push(this.createItemGroup(item), { emitEvent: false });
    super.setFormData(res);
    this.applyAddressRequired(res?.svcPlace === 'H');
    this.isSettingData = false;
    // 重新載入會重建子表列（預設啟用），需再套用一次鎖定
    this.applyLock();
  }

  /** C-2：編輯模式下 BOOKED 以外的狀態只開放 rmk */
  private applyLock(): void {
    if (this.mode() === 'b' || !this.isLocked()) return;
    for (const [name, control] of Object.entries(this.form.controls)) {
      if (name !== 'rmk') control.disable({ emitEvent: false });
    }
  }

  createItemGroup = (item?: AppointmentItemEntity) =>
    this.fb.group({
      pk: [item?.pk ?? null],
      svcType: [item?.svcType ?? null, Validators.required],
      basicsvc: [item?.basicsvc ?? null],
      basicsvcUid: [item?.basicsvcUid ?? item?.basicsvc?.pk ?? null],
      extrasvc: [item?.extrasvc ?? null],
      extrasvcUid: [item?.extrasvcUid ?? item?.extrasvc?.pk ?? null],
    });

  /** 子表開窗：未選毛孩時提示（D-2「明細子表」），否則照一般子明細視窗開啟 */
  openItemDlg = (rowData?: unknown) => {
    if (this.isLocked()) return of(null);
    if (!this.pet()) {
      this.showConfirm('請先選擇毛孩', false);
      return of(null);
    }
    return this.openDlg(rowData);
  };

  openQuickCreate(): void {
    this.dialog
      .open(PetQuickDialogComponent, { width: '560px', maxWidth: '95vw', panelClass: 'k-dialog-panel' })
      .afterClosed()
      .subscribe((pet?: QuickCreatedPet) => {
        if (pet) this.form.controls.pet.setValue(pet as AppointmentPetRef);
      });
  }

  /** C-7：存檔確認框改為列出時段重疊的當天預約；沒有重疊或未填 estMin 時用預設訊息 */
  protected override saveConfirmMessage(): Observable<string> {
    const target = this.form.getRawValue() as AppointmentEntity;
    if (target.estMin == null || !target.apptDate) return super.saveConfirmMessage();

    return this.appointmentDay.ofDay(target.apptDate).pipe(
      switchMap((sameDay) => {
        const overlaps = findOverlaps(target, sameDay ?? []);
        if (!overlaps.length) return super.saveConfirmMessage();
        const lines = overlaps
          .map((a) => `${a.apptTime}（${a.estMin} 分）${a.appointmentId ?? ''} ${a.pet?.name ?? ''}`)
          .join('、');
        return of(`與以下預約時段重疊：${lines}。仍要存檔嗎？`);
      }),
    );
  }

  /** C-3：開單成功後重新載入本預約（狀態變為已到店），並開啟新訂單的編輯頁 */
  openOrder(): void {
    this.confirmAndRun('確定要開單嗎？', () =>
      this.apiService.post<OpenedOrder>('svcorder/fromappointment', {
        pk: this.pk(),
        ver: this.form.getRawValue().ver,
      }),
    ).subscribe({
      next: (order) => {
        this.loadData(this.pk());
        this.openOrderTab(order);
      },
      error: (err) => console.error('Open order error:', err),
    });
  }

  /** 開啟訂單編輯頁分頁（同查詢頁雙擊開分頁的方式） */
  private openOrderTab(order: OpenedOrder): void {
    const path = `/svcorder/${order.pk}`;
    this.tabService.addTab({
      label: `訂單查詢(${order.svcorderId})`,
      icon: 'edit_note',
      path,
      queryParams: { mode: 'b' },
      time: Date.now(),
      type: 'edit',
    });
    this.router.navigate([path], { queryParams: { mode: 'b' } });
  }

  changeStatus(next: AppointmentStatus): void {
    const verb: Record<AppointmentStatus, string> = {
      BOOKED: '恢復預約',
      CANCELLED: '取消預約',
      NO_SHOW: '標記未到',
      ARRIVED: '',
    };
    this.confirmAndRun(`確定要${verb[next]}嗎？`, () =>
      this.apiService.post<AppointmentEntity>('appointment/status', {
        pk: this.pk(),
        status: next,
        ver: this.form.getRawValue().ver,
      }),
    ).subscribe({
      next: (res) => this.form.patchValue({ status: res.status, ver: res.ver }),
      error: (err) => {
        console.error('Status change error:', err);
        this.loadData(this.pk());
      },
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

  /** 毛孩變更：同步 petUid；C-5 物種不同時清空服務項目；C-8 到府且地址為空時帶入飼主地址 */
  private watchPetChange(): void {
    const { pet, petUid } = this.form.controls;
    let previousSpecies = pet.value?.speciesUid ?? null;
    pet.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => {
      const species = value?.speciesUid ?? null;
      if (!this.isSettingData) {
        petUid.setValue(value?.pk ?? null);
        if (previousSpecies && species !== previousSpecies) this.items.clear();
        if (this.form.controls.svcPlace.value === 'H') this.fillMemberAddress();
      }
      previousSpecies = species;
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

  /** C-8：切到府時地址為空則帶入飼主地址；切回到店清空地址與距離；到府時地址必填 */
  private watchSvcPlaceChange(): void {
    this.form.controls.svcPlace.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((place) => {
      this.applyAddressRequired(place === 'H');
      if (this.isSettingData) return;
      if (place === 'S') {
        this.form.patchValue({ address: null, km: null });
      } else if (place === 'H') {
        this.fillMemberAddress();
      }
    });
  }

  /** C-8：地址為空時帶入所選毛孩飼主的地址（pet.member 不含地址，另查會員） */
  private fillMemberAddress(): void {
    const address = this.form.controls.address;
    // 讀控制項而非 pet() signal：在 pet.valueChanges 當下 signal 還是舊值
    const memberPk = this.form.controls.pet.value?.member?.pk;
    if (address.value || !memberPk) return;
    this.apiService.get<MemberEntity>(`member/${memberPk}`).subscribe({
      next: (member) => {
        if (!address.value) address.setValue(member?.address ?? null);
      },
      error: (err) => console.error('Member address error:', err),
    });
  }

  private applyAddressRequired(required: boolean): void {
    const address = this.form.controls.address;
    if (required) {
      address.addValidators(Validators.required);
    } else {
      address.removeValidators(Validators.required);
    }
    address.updateValueAndValidity({ emitEvent: false });
  }

  /** 子表 Dialog：類型切換清空已選服務；服務選取同步 uid；依類型決定必填 */
  private watchDialogSvc(): void {
    const { svcType, basicsvc, basicsvcUid, extrasvc, extrasvcUid } = this.dialogForm.controls;
    svcType.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((type) => {
      basicsvc.setValidators(type === 'BASIC' ? Validators.required : null);
      extrasvc.setValidators(type === 'EXTRA' ? Validators.required : null);
      this.dialogForm.patchValue({ basicsvc: null, basicsvcUid: null, extrasvc: null, extrasvcUid: null });
    });
    basicsvc.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((svc) => basicsvcUid.setValue(svc?.pk ?? null, { emitEvent: false }));
    extrasvc.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((svc) => extrasvcUid.setValue(svc?.pk ?? null, { emitEvent: false }));
    basicsvc.setValidators(Validators.required);
  }
}
