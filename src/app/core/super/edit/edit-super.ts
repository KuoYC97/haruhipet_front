import {
  Directive,
  inject,
  computed,
  effect,
  signal,
  TemplateRef,
  ViewChild,
  Injector,
  OnInit,
  DestroyRef,
} from '@angular/core';
import { AbstractControl, FormArray, FormBuilder, FormGroup } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ApiService } from '../../services/api/api.service';
import { TabItem, TabService } from '../../services/tab/tab.service';
import { MatDialog } from '@angular/material/dialog';
import { ConfirmDialogComponent } from '../../../shared/edit/confirm-dialog/confirm-dialog';
import { EMPTY, Observable, of, finalize, switchMap } from 'rxjs';

interface SaveResponse {
  pk: string;
}

interface FieldError {
  field: string;
  message: string;
}

function isFieldError(item: unknown): item is FieldError {
  if (!item || typeof item !== 'object') return false;
  const { field, message } = item as Record<string, unknown>;
  return typeof field === 'string' && typeof message === 'string';
}

function childControls(control: AbstractControl): AbstractControl[] {
  return control instanceof FormGroup || control instanceof FormArray ? Object.values(control.controls) : [];
}

/**
 * 前端驗證是否不通過，不計 `server` 錯誤。`setErrors({ server })` 會蓋掉前端驗證結果，
 * 故帶 `server` 錯誤的控制項改以其 validator 重新判斷。
 */
function hasClientErrors(control: AbstractControl): boolean {
  if (control.disabled) return false;
  const ownErrors = control.errors?.['server'] ? control.validator?.(control) : control.errors;
  return !!ownErrors || childControls(control).some(hasClientErrors);
}

/**
 * 以前端驗證結果取代帶 `server` 錯誤的控制項的錯誤（含子表）。用 setErrors 而非 updateValueAndValidity：
 * 只發 statusChanges（`app-edit-grid` 據此重繪），不發 valueChanges（值沒變，不可引發頁面連動）
 */
function clearServerErrors(control: AbstractControl): void {
  childControls(control).forEach(clearServerErrors);
  if (control.errors?.['server']) control.setErrors(control.validator?.(control) ?? null);
}

/** 取出 Problem Details 的 `errors`，格式不符的項目略過 */
function fieldErrors(body: unknown): FieldError[] {
  if (!body || typeof body !== 'object') return [];
  const errors = (body as Record<string, unknown>)['errors'];
  return Array.isArray(errors) ? errors.filter(isFieldError) : [];
}

/**
 * 編輯頁面基礎抽象類別 (EditSuper)
 *
 * 供所有「編輯/新增頁面 (Edit Pages)」繼承的基底類別 (Base Class)。
 * 封裝了與單筆資料編輯相關的核心流程，包含：
 * 1. 根據 URL Mode (`a` 新增, `m` 編輯, `b` 瀏覽) 自動載入資料或設定表單狀態 (`enable`/`disable`)
 * 2. 統整與底層 API 的互動邏輯 (`createData`, `loadData`, `onSave`, `onDelete`)
 * 3. 使用者體驗防護（未儲存警告、刪除確認、重複送出防呆）
 * 4. 內建 Sub-Dialog (子明細視窗) 開啟與狀態維護機制 (`openDlg`)
 *
 * @example
 * ```typescript
 * import { Component } from '@angular/core';
 * import { Validators } from '@angular/forms';
 * import { EditSuper } from '@super/edit-super';
 *
 * @Component({
 *   selector: 'app-member-edit',
 *   template: `
 *     <form [formGroup]="form">
 *       <!-- 欄位實作... -->
 *       <app-edit-bar
 *         [mode]="mode()"
 *         (edit)="onEdit()"
 *         (save)="onSave()"
 *         (cancelClick)="onCancel()">
 *       </app-edit-bar>
 *     </form>
 *   `
 * })
 * export class MemberEdit extends EditSuper {
 *   // 必須實作 abstract 的 form
 *   form = this.fb.group({
 *     id: [''],
 *     name: ['', Validators.required]
 *   });
 * }
 * ```
 */
@Directive()
export abstract class EditSuper<T> implements OnInit {
  @ViewChild('dialogTemplate') dialogTemplate?: TemplateRef<unknown>;

  protected injector = inject(Injector);
  protected destroyRef = inject(DestroyRef);
  protected apiService = inject(ApiService);
  protected tabService = inject(TabService);
  protected router = inject(Router);
  protected activatedRoute = inject(ActivatedRoute);
  protected fb = inject(FormBuilder);
  protected dialog = inject(MatDialog);

  abstract form: FormGroup;
  dialogForm?: FormGroup;

  /** 存檔後用於更新分頁標題的欄位；顯示名稱不叫 name 的模組覆寫它（例：menu 用 'label'） */
  protected titleField: keyof T = 'name' as keyof T;

  isSubmitting = signal(false);
  editDlgMode = signal<'a' | 'm' | 'b'>('b');

  /** 表單 `status` 欄位是否為 ACTIVE；表單沒有 `status` 欄位的頁面恆為 false */
  isActive = signal(false);

  /** `toggleStatus()` 確認訊息的主詞，各頁面覆寫（例：'此會員'） */
  protected statusSubject = '此資料';

  params = toSignal(this.activatedRoute.params);
  query = toSignal(this.activatedRoute.queryParams);

  route = computed(() => ({
    pk: this.params()?.['pk'],
    mode: this.query()?.['mode'] as string | undefined,
    base: this.router.url.split('?')[0].split('/')[1],
    path: this.router.url.split('?')[0],
  }));
  pk = computed(() => this.route().pk);
  /** 網址沒帶 mode 或值不合法（書籤、手動輸入）時視為瀏覽，避免未按「編輯」就能修改 */
  mode = computed<'a' | 'm' | 'b'>(() => {
    const mode = this.route().mode;
    return mode === 'a' || mode === 'm' ? mode : 'b';
  });
  basePath = computed(() => this.route().base);
  url = computed(() => this.route().path);

  get currentTab(): TabItem | undefined {
    const currentPath = this.router.url.split('?')[0];
    return this.tabService.openedTabs().find((item) => item.path === currentPath);
  }

  ngOnInit(): void {
    // dialogForm 由子類別覆寫，基底類別欄位初始化時還拿不到，在此記住初始值
    if (this.dialogForm) this.rememberDialogDefaults(this.dialogForm);

    const statusControl = this.form.get('status');
    this.isActive.set(statusControl?.value === 'ACTIVE');
    statusControl?.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => this.isActive.set(value === 'ACTIVE'));

    effect(
      () => {
        const mode = this.mode();
        const pk = this.pk();

        if (mode === 'a') {
          this.createData();
        } else if (pk) {
          this.loadData(pk);
        }

        if (mode === 'b') {
          this.form.disable();
        } else {
          this.form.enable();
        }
      },
      { injector: this.injector },
    );
  }

  createData(): void {
    this.apiService
      .get<T>(`${this.basePath()}/create`)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => this.setFormData(res),
        error: (err) => console.error('Create error:', err),
      });
  }

  loadData(pk: string): void {
    this.apiService
      .get<T>(`${this.basePath()}/${pk}`)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.setFormData(res);
          // 子表新列預設為可編輯，加進已鎖住的表單會讓整個表單變回未鎖；瀏覽模式下重新鎖一次
          if (this.mode() === 'b') this.form.disable({ emitEvent: false });
        },
        error: (err: HttpErrorResponse) => {
          console.error('Load error:', err);
          if (err.status === 404) this.leaveMissingRecord();
        },
      });
  }

  /** 查無資料（已被刪除等）：關閉分頁；分頁清單沒有此頁（書籤／直接輸入網址）時導向查詢頁。訊息由 ApiService 顯示 */
  private leaveMissingRecord(): void {
    const url = this.url();
    if (this.tabService.openedTabs().some((tab) => tab.path === url)) {
      this.tabService.closeTab(url);
    } else {
      this.router.navigate([`/${this.basePath()}/query`]);
    }
  }

  protected setFormData(res: T): void {
    this.form.patchValue(res as Record<string, unknown>);
  }

  onCancel(): void {
    const mode = this.mode();

    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: { message: '資料尚未儲存，確定要取消變更嗎？' },
    });

    dialogRef
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => {
        if (result) {
          if (mode === 'a') {
            this.tabService.closeTab(this.url());
          } else {
            this.tabService.updateTab(this.url(), {
              queryParams: { ...this.query(), mode: 'b' },
            });
            // 改回 mode=b 後由 ngOnInit 的 effect 重新載入資料，這裡不另外呼叫 loadData
            this.router.navigate([], {
              relativeTo: this.activatedRoute,
              queryParams: { mode: 'b' },
              queryParamsHandling: 'merge',
            });
          }
        }
      });
  }

  /** 存檔確認框的訊息；需先查資料才能決定訊息的頁面覆寫（例：appointment 的時段重疊提醒） */
  protected saveConfirmMessage(): Observable<string> {
    return of('確定要儲存變更嗎？');
  }

  onSave(): void {
    if (hasClientErrors(this.form)) {
      this.form.markAllAsTouched();
      // 不只必填，maxLength、pattern 等驗證失敗也會走到這裡；未通過的欄位已由 markAllAsTouched 標示
      this.showConfirm('尚有欄位未填寫或格式不正確', false);
      return;
    }

    if (this.isSubmitting()) return;

    this.isSubmitting.set(true);

    this.saveConfirmMessage()
      .pipe(
        switchMap((message) => this.dialog.open(ConfirmDialogComponent, { data: { message } }).afterClosed()),
        switchMap((result) => {
          if (!result) return EMPTY;
          clearServerErrors(this.form);
          return this.apiService.post<T & SaveResponse>(`${this.basePath()}/save`, this.form.getRawValue());
        }),
        finalize(() => this.isSubmitting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (res) => {
          const title = this.currentTab?.label.split('(')[0];
          const pk = this.mode() === 'a' ? res.pk : this.pk();

          this.tabService.updateTab(this.url(), {
            label: `${title}(${res[this.titleField]})`,
            path: `/${this.basePath()}/${pk}`,
            queryParams: { mode: 'b' },
          });

          this.router.navigate(['../', pk], {
            relativeTo: this.activatedRoute,
            queryParams: { mode: 'b' },
            queryParamsHandling: 'merge',
          });
          // 不以回傳值填表單：回傳的子表順序（@OrderBy）與唯讀關聯欄位和 GET 不一致；改為 mode=b 後由 ngOnInit 的 effect 重新載入
        },
        error: (err: HttpErrorResponse) => {
          console.error('Save error:', err);
          this.applyFieldErrors(err.error);
        },
      });
  }

  /** 後端 Problem Details 的 `errors`（`@Valid` 驗證失敗）逐筆標到對應的表單控制項，key 為 `server`。 */
  private applyFieldErrors(body: unknown): void {
    for (const { field, message } of fieldErrors(body)) {
      // 子表路徑 emrs[0].name → emrs.0.name（FormGroup.get 的路徑格式）
      const control = this.form.get(field.replace(/\[(\d+)\]/g, '.$1'));
      control?.setErrors({ server: message });
      control?.markAsTouched();
    }
  }

  onDelete(): void {
    const pk = this.pk();
    if (!pk) return;
    if (this.isSubmitting()) return;

    this.isSubmitting.set(true);

    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: { message: '確定要刪除此資料嗎？' },
    });

    dialogRef
      .afterClosed()
      .pipe(
        switchMap((result) => (result ? this.apiService.postText(`${this.basePath()}/delete`, pk) : EMPTY)),
        finalize(() => this.isSubmitting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.showConfirm('刪除成功', false);
          this.tabService.closeTab(this.url());
        },
        error: (err) => console.error('Delete error:', err),
      });
  }

  /**
   * 切換停用／啟用：確認後呼叫 `POST {module}/status`，成功以回傳值更新表單的 `status` 與 `ver`。
   * 約定：表單須有 `status`、`ver` 欄位，後端回傳完整 Entity。失敗時重載資料。
   */
  toggleStatus(): void {
    if (this.isSubmitting()) return;

    const pk = this.pk();
    if (!pk) return;

    const ver = this.form.get('ver')?.value;
    const nextStatus = this.isActive() ? 'INACTIVE' : 'ACTIVE';
    const message = `確定要${nextStatus === 'INACTIVE' ? '停用' : '啟用'}${this.statusSubject}嗎？`;

    // 提前鎖定，避免確認框開啟期間使用者切到編輯/新增或重複點擊開出第二個確認框
    this.isSubmitting.set(true);

    this.showConfirm(message)
      .afterClosed()
      .pipe(
        switchMap((result) =>
          result
            ? this.apiService.post<{ status: string; ver: number }>(`${this.basePath()}/status`, {
                pk,
                status: nextStatus,
                ver,
              })
            : EMPTY,
        ),
        finalize(() => this.isSubmitting.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (res) => this.form.patchValue({ status: res.status, ver: res.ver }),
        error: (err) => {
          console.error('Status change error:', err);
          this.loadData(pk);
        },
      });
  }

  onEdit(): void {
    this.tabService.updateTab(this.url(), {
      queryParams: { ...this.query(), mode: 'm' },
    });
    this.router.navigate([], {
      relativeTo: this.activatedRoute,
      queryParams: { mode: 'm' },
      queryParamsHandling: 'merge',
    });
  }

  onAdd(): void {
    const title = this.currentTab?.label.split('(')[0];

    this.tabService.addTab({
      label: `${title}(新增)`,
      icon: 'edit_note',
      path: `/${this.basePath()}/add`,
      queryParams: { mode: 'a' },
      time: Date.now(),
      type: 'edit',
    });

    this.router.navigate(['../', 'add'], {
      relativeTo: this.activatedRoute,
      queryParams: { mode: 'a' },
    });
  }

  /** 各彈窗表單的初始值，新增明細時還原用 */
  private dialogFormDefaults = new WeakMap<FormGroup, unknown>();

  /** 在表單帶入任何資料前記住初始值；已記過的不覆蓋 */
  private rememberDialogDefaults(form: FormGroup): void {
    if (!this.dialogFormDefaults.has(form)) {
      this.dialogFormDefaults.set(form, form.getRawValue());
    }
  }

  /** 單一子表頁面使用：開啟 `#dialogTemplate` 樣板，並操作 `dialogForm`。 */
  openDlg = (rowData?: unknown) => this.createOpenDlg(() => this.dialogTemplate, this.dialogForm)(rowData);

  /**
   * 建立子明細視窗的開窗函式，供有多個子表的頁面讓每個子表各自指定彈窗樣板與表單。
   * 行為與 `openDlg` 相同：瀏覽模式或取不到樣板時回傳 `of(null)`；有 `rowData` 為編輯（m），否則為新增（a）。
   *
   * @param getTemplate 取得彈窗樣板。呼叫開窗時才取得，因為 `@ViewChild` 在欄位初始化時尚未就緒
   * @param form 該彈窗綁定的表單（選填）
   *
   * @example
   * ```typescript
   * @ViewChild('sizeDialogTemplate') sizeDialog?: TemplateRef<unknown>;
   * sizeForm = this.fb.group({ name: [''] });
   * openSizeDlg = this.createOpenDlg(() => this.sizeDialog, this.sizeForm);
   * ```
   * ```html
   * <app-edit-grid [openDialog]="openSizeDlg" ... />
   * ```
   */
  createOpenDlg(getTemplate: () => TemplateRef<unknown> | undefined, form?: FormGroup) {
    if (form) this.rememberDialogDefaults(form);
    return (rowData?: unknown) => {
      if (this.mode() === 'b') return of(null);
      const template = getTemplate();
      if (!template) return of(null);

      this.editDlgMode.set(rowData ? 'm' : 'a');

      if (form) {
        // 先還原為初始值再帶入該列，避免列資料缺少的欄位（如停用的控制項不在 value 內）殘留上一次開窗的值；
        // 不用無參數 reset()（會把 fb.group 宣告的預設值清成 null）
        form.reset(this.dialogFormDefaults.get(form));
        if (rowData) form.patchValue(rowData as Record<string, unknown>);
      }

      return this.dialog.open(template, { maxWidth: '95vw', disableClose: true }).afterClosed();
    };
  }

  showConfirm(message: string, showCancel = true) {
    return this.dialog.open(ConfirmDialogComponent, {
      data: { message, showCancel },
    });
  }
}
