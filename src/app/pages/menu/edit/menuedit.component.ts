import { ChangeDetectionStrategy, Component, OnInit, computed, effect, signal, untracked, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Routes } from '@angular/router';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { EditBarComponent } from '../../../shared/edit/edit-bar/edit-bar';
import { FormFieldComponent } from '../../../shared/edit/forms/form-field/form-field';
import { InputNumberComponent } from '../../../shared/edit/forms/inputs/input-number/input-number';
import { InputSelectComponent, SelectOption } from '../../../shared/edit/forms/inputs/input-select/input-select';
import { InputRadioComponent, RadioOption } from '../../../shared/edit/forms/inputs/input-radio/input-radio';
import { LayoutComponent } from '../../../shared/layout/layout';
import { EditSuper } from '../../../core/super/edit/edit-super';
import { MenuEntity, MenuStatus, menuFormGroup } from '../../../models/menu.model';
import { MenuOptionsService } from '../../../core/services/menu/menu-options.service';

type NodeKind = 'dir' | 'page';

/** 路由下拉不收的路徑：非功能頁與開發用 sandbox；含 `:` 的編輯頁路由另外排除 */
const EXCLUDED_PATHS = ['', '**', 'login', 'main', 'test/query'];

/** 攤平路由設定，回傳所有葉節點的完整路徑（不含開頭斜線） */
function flattenRoutes(routes: Routes, prefix = ''): string[] {
  return routes.flatMap((r) => {
    const full = [prefix, r.path].filter(Boolean).join('/');
    return r.children ? flattenRoutes(r.children, full) : [full];
  });
}

@Component({
  selector: 'app-menuedit',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatIconModule,
    FormFieldComponent,
    InputNumberComponent,
    InputSelectComponent,
    InputRadioComponent,
    EditBarComponent,
    LayoutComponent,
  ],
  templateUrl: './menuedit.component.html',
  styleUrl: './menuedit.component.scss',
})
export class MenuEditComponent extends EditSuper<MenuEntity> implements OnInit {
  private menuOptions = inject(MenuOptionsService);
  form = menuFormGroup(this.fb);
  protected override titleField: keyof MenuEntity = 'label';

  /** 節點種類只存在於畫面，不進 form，不送給後端 */
  nodeKind = new FormControl<NodeKind>('page', { nonNullable: true });
  nodeKindValue = toSignal(this.nodeKind.valueChanges, { initialValue: this.nodeKind.value });
  private nodeIdValue = toSignal(this.form.controls.nodeId.valueChanges, {
    initialValue: this.form.controls.nodeId.value,
  });
  iconValue = toSignal(this.form.controls.icon.valueChanges, { initialValue: this.form.controls.icon.value });

  nodeKindOptions = signal<RadioOption[]>([
    { label: '目錄', value: 'dir' },
    { label: '頁面', value: 'page' },
  ]);

  statusOptions = signal<RadioOption[]>([
    { label: '啟用', value: 'ACTIVE' satisfies MenuStatus },
    { label: '停用', value: 'INACTIVE' satisfies MenuStatus },
  ]);

  private readonly routePaths = flattenRoutes(this.router.config)
    .filter((p) => !EXCLUDED_PATHS.includes(p) && !p.includes(':'))
    .map((p) => `/${p}`);

  /**
   * 排除全部節點（GraphQL `menuOptions`）中已被其他節點使用的 path，本節點自己的保留。
   * menuList 尚未載入完成時回傳空陣列，避免競態下暫時把已被佔用的路徑一併列出。
   */
  pathOptions = computed<SelectOption[]>(() => {
    if (!this.menuListLoaded()) return [];
    const usedByOthers = new Set(
      this.menuList()
        .filter((m) => m.path && m.pk !== this.pk())
        .map((m) => m.path),
    );
    return this.routePaths.filter((p) => !usedByOthers.has(p)).map((p) => ({ label: p, value: p }));
  });

  iconOptions = signal<SelectOption[]>(
    [
      ['folder', '資料夾'],
      ['people', '多人'],
      ['person', '人員'],
      ['manage_accounts', '帳號管理'],
      ['pets', '寵物'],
      ['cruelty_free', '兔子'],
      ['content_cut', '剪刀'],
      ['add_circle', '加號'],
      ['event', '行事曆'],
      ['calendar_month', '月曆'],
      ['receipt_long', '單據'],
      ['payments', '付款'],
      ['sell', '價格標籤'],
      ['straighten', '尺規'],
      ['local_shipping', '到府'],
      ['directions_car', '汽車'],
      ['category', '分類'],
      ['inventory_2', '收納盒'],
      ['style', '造型'],
      ['list', '清單'],
      ['code', '代碼'],
      ['menu', '選單'],
      ['settings', '設定'],
    ].map(([value, label]) => ({ label: `${value}（${label}）`, value })),
  );

  private menuList = signal<MenuEntity[]>([]);
  /** GraphQL `menuOptions` 是否已完成（成功或失敗都算數，僅用於下方判斷的競態保護） */
  private menuListLoaded = signal(false);

  /**
   * 修改模式下，本節點是否有子節點（清單中有其他節點的 parentId 等於本節點的 nodeId）。
   * menuList 尚未載入完成時保守回傳 true，避免競態下誤判為「無子節點」而放行鎖定與刪除。
   */
  private hasChildren = computed(() => {
    if (!this.menuListLoaded()) return true;
    const nodeId = this.nodeIdValue();
    return !!nodeId && this.menuList().some((m) => m.parentId === nodeId);
  });

  /** 載入時這筆節點的上層節點；它已停用時仍要留在下拉選項，否則下拉顯示空白 */
  private loadedParentId = signal<string | null>(null);

  /**
   * 上層節點只能選第一層的目錄節點，並排除自己——選單固定兩層。
   * 只列啟用的目錄（掛到停用目錄底下的頁面不會出現在側邊選單）；載入時原本的上層節點已停用則保留並標示。
   */
  parentOptions = computed<SelectOption[]>(() =>
    this.menuList()
      .filter((m) => !m.path && !m.parentId && m.pk !== this.pk())
      .filter((m) => m.status === 'ACTIVE' || m.nodeId === this.loadedParentId())
      .map((m) => ({ label: m.status === 'ACTIVE' ? m.label : `${m.label}（停用）`, value: m.nodeId })),
  );

  override ngOnInit(): void {
    super.ngOnInit();

    effect(
      () => {
        if (this.mode() === 'b' || (this.mode() === 'm' && this.hasChildren())) {
          this.nodeKind.disable({ emitEvent: false });
        } else {
          this.nodeKind.enable({ emitEvent: false });
        }
      },
      { injector: this.injector },
    );

    this.nodeKind.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((kind) => this.applyNodeKind(kind));

    this.form.controls.path.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((path) => this.form.controls.type.setValue(path ? (path.split('/').pop() ?? null) : null));

    this.applyNodeKind(this.nodeKind.value);

    effect(
      () => {
        this.pk();
        this.mode();
        untracked(() => this.loadMenuList());
      },
      { injector: this.injector },
    );
  }

  /** 路由 pk／mode 變更時重載：元件在存檔後按「新增」會被沿用，不重載則新目錄不在上層節點下拉 */
  private loadMenuList(): void {
    this.menuListLoaded.set(false);
    this.menuOptions
      .all()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.menuList.set(res);
          this.menuListLoaded.set(true);
        },
        error: (err) => console.error('Menu list error:', err),
      });
  }

  /** 該節點有子節點時中止，提示原因；不開確認框、不送請求（見 docs/specs/menu/menu.md D-2） */
  override onDelete(): void {
    if (this.hasChildren()) {
      this.showConfirm('此節點有子節點，請先處理子節點再刪除', false);
      return;
    }
    super.onDelete();
  }

  protected override setFormData(res: MenuEntity): void {
    super.setFormData(res);
    this.loadedParentId.set(res.parentId ?? null);
    this.nodeKind.setValue(res.path ? 'page' : 'dir');
  }

  /** 目錄節點的 path、type、parentId 恆為空；頁面節點的 path 必填 */
  private applyNodeKind(kind: NodeKind): void {
    const { path, type, parentId } = this.form.controls;
    if (kind === 'dir') {
      path.clearValidators();
      path.setValue(null);
      type.setValue(null);
      parentId.setValue(null);
    } else {
      path.setValidators(Validators.required);
    }
    path.updateValueAndValidity();
  }
}
