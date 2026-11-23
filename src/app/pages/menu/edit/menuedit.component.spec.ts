import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, Routes } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { TranslateModule } from '@ngx-translate/core';
import { BehaviorSubject, NEVER, of } from 'rxjs';

import { MenuEditComponent } from './menuedit.component';
import { ApiService } from '../../../core/services/api/api.service';
import { TabService } from '../../../core/services/tab/tab.service';
import { MenuEntity } from '../../../models/menu.model';
import { menuRow } from '../../../models/menu.model.fixtures';
import { MenuOptionsService } from '../../../core/services/menu/menu-options.service';

/** 攤平後只剩 pet/query、code/query、menu/query 三個路由可選，貼近 app.routes.ts 的排除規則 */
const ROUTES_FIXTURE: Routes = [
  { path: 'login' },
  {
    path: '',
    children: [
      { path: '', redirectTo: 'main', pathMatch: 'full' },
      { path: 'main' },
      { path: 'pet/query' },
      { path: 'pet/:pk' },
      { path: 'code/query' },
      { path: 'code/:pk' },
      { path: 'menu/query' },
      { path: 'menu/:pk' },
    ],
  },
  { path: '**' },
];

/** 目錄節點 dir_x 底下掛著子節點 root_y，用於「有子節點」情境 */
const DIR_WITH_CHILD_MENULIST: MenuEntity[] = [
  menuRow({ pk: 'pk_dir', nodeId: 'dir_x', label: '目錄X' }),
  menuRow({ pk: 'pk_child', nodeId: 'root_y', parentId: 'dir_x', path: '/pet/query' }),
];
const DIR_WITH_CHILD_LOAD_RESULT = menuRow({ pk: 'pk_dir', nodeId: 'dir_x', label: '目錄X' });

/** 葉節點 root_pet，沒有任何子節點，用於「無子節點」情境 */
const LEAF_MENULIST: MenuEntity[] = [
  menuRow({ pk: 'pk_pet', nodeId: 'root_pet', label: '毛孩資料', path: '/pet/query' }),
];
const LEAF_LOAD_RESULT = menuRow({ pk: 'pk_pet', nodeId: 'root_pet', label: '毛孩資料', path: '/pet/query' });

describe('MenuEditComponent', () => {
  async function setup(options: {
    pk: string;
    mode: 'a' | 'm' | 'b';
    menuList: MenuEntity[];
    loadResult?: MenuEntity;
    /** true 時 menuOptions 永不回應，模擬 menuList 尚未載入完成的競態視窗 */
    menuListPending?: boolean;
    /** 提供時，queryParams 改由它發出，用來模擬同一個元件被沿用、路由 mode 變更 */
    queryParams$?: BehaviorSubject<{ mode: 'a' | 'm' | 'b' }>;
  }) {
    const mockApiService = {
      get: jest.fn(() => of(options.loadResult ?? menuRow({ nodeId: 'unused' }))),
      post: jest.fn().mockReturnValue(of({})),
      postText: jest.fn().mockReturnValue(of('')),
    };

    const mockMenuOptions = {
      all: jest.fn(() => (options.menuListPending ? NEVER : of(options.menuList))),
    };

    const mockTabService = {
      openedTabs: jest.fn().mockReturnValue([]),
      addTab: jest.fn(),
      updateTab: jest.fn(),
      closeTab: jest.fn(),
    };

    const mockDialog = { open: jest.fn().mockReturnValue({ afterClosed: () => of(false) }) };

    await TestBed.configureTestingModule({
      imports: [MenuEditComponent, TranslateModule.forRoot(), NoopAnimationsModule],
      providers: [
        { provide: ApiService, useValue: mockApiService },
        { provide: MenuOptionsService, useValue: mockMenuOptions },
        { provide: TabService, useValue: mockTabService },
        { provide: MatDialog, useValue: mockDialog },
        {
          provide: Router,
          useValue: { url: `/menu/${options.pk}?mode=${options.mode}`, navigate: jest.fn(), config: ROUTES_FIXTURE },
        },
        {
          provide: ActivatedRoute,
          useValue: {
            params: of({ pk: options.pk }),
            queryParams: options.queryParams$ ?? of({ mode: options.mode }),
          },
        },
      ],
    }).compileComponents();

    const fixture: ComponentFixture<MenuEditComponent> = TestBed.createComponent(MenuEditComponent);
    fixture.detectChanges();

    return { fixture, component: fixture.componentInstance, mockDialog, mockApiService, mockMenuOptions };
  }

  describe('pathOptions', () => {
    it('排除已被其他節點使用的路徑，保留自己原本的路徑', async () => {
      const { component } = await setup({
        pk: 'pk_code',
        mode: 'm',
        menuList: [
          menuRow({ pk: 'pk_pet', nodeId: 'root_pet', path: '/pet/query' }),
          menuRow({ pk: 'pk_code', nodeId: 'root_code', path: '/code/query' }),
        ],
      });

      expect(component.pathOptions().map((o) => o.value)).toEqual(['/code/query', '/menu/query']);
    });
  });

  describe('節點代碼格式', () => {
    it.each(['ZZ_QA', 'dir-member', 'dir member'])('「%s」不符格式時，欄位下方顯示原因且表單不通過', async (value) => {
      const { component } = await setup({ pk: 'add', mode: 'a', menuList: [] });
      const control = component.form.controls.nodeId;

      control.setValue(value);

      expect(control.errors?.['server']).toBe('節點代碼只允許小寫英文、數字、底線');
      expect(control.valid).toBe(false);
    });

    it('小寫英文、數字、底線組成時通過', async () => {
      const { component } = await setup({ pk: 'add', mode: 'a', menuList: [] });
      const control = component.form.controls.nodeId;

      control.setValue('dir_new_01');

      expect(control.errors).toBeNull();
    });
  });

  describe('iconOptions', () => {
    it.each(['inventory_2', 'directions_car', 'style'])(
      '包含現有選單資料使用的圖示 %s，編輯時下拉不會顯示空白',
      async (icon) => {
        const { component } = await setup({ pk: 'pk_x', mode: 'm', menuList: [] });
        expect(component.iconOptions().map((o) => o.value)).toContain(icon);
      },
    );
  });

  describe('parentOptions', () => {
    it('只列啟用的第一層目錄，停用的目錄不列入', async () => {
      const { component } = await setup({
        pk: 'pk_page',
        mode: 'm',
        menuList: [
          menuRow({ pk: 'pk_on', nodeId: 'dir_on', label: '啟用目錄' }),
          menuRow({ pk: 'pk_off', nodeId: 'dir_off', label: '停用目錄', status: 'INACTIVE' }),
        ],
        loadResult: menuRow({ pk: 'pk_page', nodeId: 'root_x', parentId: 'dir_on', path: '/code/query' }),
      });

      expect(component.parentOptions()).toEqual([{ label: '啟用目錄', value: 'dir_on' }]);
    });

    it('載入的節點原本就掛在停用的目錄底下時，保留該目錄並標示（停用），下拉不會空白', async () => {
      const { component } = await setup({
        pk: 'pk_page',
        mode: 'm',
        menuList: [
          menuRow({ pk: 'pk_on', nodeId: 'dir_on', label: '啟用目錄' }),
          menuRow({ pk: 'pk_off', nodeId: 'dir_off', label: '停用目錄', status: 'INACTIVE' }),
          menuRow({ pk: 'pk_off2', nodeId: 'dir_off2', label: '另一個停用目錄', status: 'INACTIVE' }),
        ],
        loadResult: menuRow({ pk: 'pk_page', nodeId: 'root_x', parentId: 'dir_off', path: '/code/query' }),
      });

      expect(component.parentOptions()).toEqual([
        { label: '啟用目錄', value: 'dir_on' },
        { label: '停用目錄（停用）', value: 'dir_off' },
      ]);
    });

    it('同一個元件從修改模式切到新增模式時，重新載入上層節點清單', async () => {
      const queryParams$ = new BehaviorSubject<{ mode: 'a' | 'm' | 'b' }>({ mode: 'm' });
      const dirA = menuRow({ pk: 'pk_a', nodeId: 'dir_a', label: '目錄A' });
      const dirB = menuRow({ pk: 'pk_b', nodeId: 'dir_b', label: '目錄B' });
      const { fixture, component, mockMenuOptions } = await setup({
        pk: 'pk_a',
        mode: 'm',
        menuList: [dirA],
        loadResult: dirA,
        queryParams$,
      });
      expect(component.parentOptions().map((o) => o.value)).toEqual([]);

      mockMenuOptions.all.mockReturnValue(of([dirA, dirB]));
      queryParams$.next({ mode: 'a' });
      fixture.detectChanges();

      expect(component.parentOptions().map((o) => o.value)).toEqual(['dir_b']);
      expect(mockMenuOptions.all).toHaveBeenCalledTimes(2);
    });
  });

  describe('nodeKind.disabled', () => {
    it('修改模式下，該節點有子節點時鎖定為目錄', async () => {
      const { component } = await setup({
        pk: 'pk_dir',
        mode: 'm',
        menuList: DIR_WITH_CHILD_MENULIST,
        loadResult: DIR_WITH_CHILD_LOAD_RESULT,
      });

      expect(component.nodeKind.disabled).toBe(true);
    });

    it('修改模式下，該節點沒有子節點時仍可編輯', async () => {
      const { component } = await setup({
        pk: 'pk_pet',
        mode: 'm',
        menuList: LEAF_MENULIST,
        loadResult: LEAF_LOAD_RESULT,
      });

      expect(component.nodeKind.disabled).toBe(false);
    });
  });

  describe('onDelete', () => {
    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('該節點有子節點時，提示原因並中止，不開確認框、不送請求', async () => {
      const { component, mockDialog, mockApiService } = await setup({
        pk: 'pk_dir',
        mode: 'm',
        menuList: DIR_WITH_CHILD_MENULIST,
        loadResult: DIR_WITH_CHILD_LOAD_RESULT,
      });
      const showConfirmSpy = jest.spyOn(component, 'showConfirm').mockReturnValue({} as never);

      component.onDelete();

      expect(showConfirmSpy).toHaveBeenCalled();
      expect(mockDialog.open).not.toHaveBeenCalled();
      expect(mockApiService.postText).not.toHaveBeenCalled();
    });

    it('該節點沒有子節點時，照常開確認框', async () => {
      const { component, mockDialog } = await setup({
        pk: 'pk_pet',
        mode: 'm',
        menuList: LEAF_MENULIST,
        loadResult: LEAF_LOAD_RESULT,
      });
      const showConfirmSpy = jest.spyOn(component, 'showConfirm').mockReturnValue({} as never);

      component.onDelete();

      expect(showConfirmSpy).not.toHaveBeenCalled();
      expect(mockDialog.open).toHaveBeenCalled();
    });
  });

  describe('menuList 尚未載入完成時的保守預設', () => {
    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('menuOptions 未回應前，即使節點實際無子節點，也鎖定編輯、清空路徑選項、擋下刪除', async () => {
      const { component, mockDialog, mockApiService } = await setup({
        pk: 'pk_pet',
        mode: 'm',
        menuList: LEAF_MENULIST,
        loadResult: LEAF_LOAD_RESULT,
        menuListPending: true,
      });
      const showConfirmSpy = jest.spyOn(component, 'showConfirm').mockReturnValue({} as never);

      expect(component.nodeKind.disabled).toBe(true);
      expect(component.pathOptions()).toEqual([]);

      component.onDelete();

      expect(showConfirmSpy).toHaveBeenCalled();
      expect(mockDialog.open).not.toHaveBeenCalled();
      expect(mockApiService.postText).not.toHaveBeenCalled();
    });
  });
});
