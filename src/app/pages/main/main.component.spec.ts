import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { TranslateModule } from '@ngx-translate/core';
import { Observable, of, throwError } from 'rxjs';

import { MainComponent } from './main.component';
import { MenuOptionsService } from '../../core/services/menu/menu-options.service';
import { ApiService } from '../../core/services/api/api.service';
import { TabItem, TabService } from '../../core/services/tab/tab.service';
import { MenuEntity, MenuStatus } from '../../models/menu.model';
import { menuRow } from '../../models/menu.model.fixtures';

describe('MainComponent', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  async function setup(menuList$: Observable<MenuEntity[]>, tabs: TabItem[] = []) {
    const mockMenuOptions = { all: jest.fn().mockReturnValue(menuList$) };
    /** 頁首（登入資訊）使用 ApiService */
    const mockApiService = { get: jest.fn().mockReturnValue(of(null)) };
    const mockTabService = {
      openedTabs: jest.fn().mockReturnValue(tabs),
      addTab: jest.fn(),
      updateTab: jest.fn(),
      closeTab: jest.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [MainComponent, TranslateModule.forRoot(), NoopAnimationsModule],
      providers: [
        // 萬用無元件路由：讓測試可以實際導航以觸發 NavigationEnd
        provideRouter([{ path: '**', children: [] }]),
        { provide: MenuOptionsService, useValue: mockMenuOptions },
        { provide: ApiService, useValue: mockApiService },
        { provide: TabService, useValue: mockTabService },
      ],
    }).compileComponents();

    const fixture: ComponentFixture<MainComponent> = TestBed.createComponent(MainComponent);
    fixture.detectChanges();

    return { fixture, component: fixture.componentInstance };
  }

  it('should create', async () => {
    const { component } = await setup(of([]));
    expect(component).toBeTruthy();
  });

  describe('建樹', () => {
    it('把子節點掛到 parentId 指向的父節點底下', async () => {
      const { component } = await setup(
        of([
          menuRow({ nodeId: 'dir_member', label: '客戶管理' }),
          menuRow({ nodeId: 'root_pet', label: '毛孩資料', parentId: 'dir_member', path: '/pet/query' }),
        ]),
      );

      const tree = component.menuItems();
      expect(tree.length).toBe(2);
      expect(tree[0].label).toBe('客戶管理');
      expect(tree[0].children?.map((c) => c.label)).toEqual(['毛孩資料']);
      // 完整核對補入的逃生門節點內容，全檔案原本沒有測試驗過 icon／type／nodeId
      expect(tree[1]).toEqual({
        nodeId: 'root_menu',
        label: '選單管理',
        icon: 'menu',
        path: '/menu/query',
        type: 'query',
      });
    });

    it('parentId 指向不存在的節點時落到第一層，不整個消失', async () => {
      const { component } = await setup(
        of([menuRow({ nodeId: 'root_pet', label: '毛孩資料', parentId: 'dir_ghost', path: '/pet/query' })]),
      );

      expect(component.menuItems().map((i) => i.label)).toEqual(['毛孩資料', '選單管理']);
    });
  });

  describe('停用節點剪枝', () => {
    it('剪掉 status 為 INACTIVE 的節點', async () => {
      const { component } = await setup(
        of([
          menuRow({ nodeId: 'root_pet', label: '毛孩資料', path: '/pet/query' }),
          menuRow({ nodeId: 'root_code', label: '共用代碼', path: '/code/query', status: 'INACTIVE' }),
        ]),
      );

      expect(component.menuItems().map((i) => i.label)).toEqual(['毛孩資料', '選單管理']);
    });

    it('剪掉 status 不是 ACTIVE 的節點，包含遷移前殘留的舊值', async () => {
      // 舊值 '1' 已不在 MenuStatus 內，需繞過型別才能模擬殘留資料
      const legacyStatus = '1' as string as MenuStatus;
      const { component } = await setup(
        of([
          menuRow({ nodeId: 'root_pet', label: '毛孩資料', path: '/pet/query' }),
          menuRow({ nodeId: 'root_code', label: '共用代碼', path: '/code/query', status: legacyStatus }),
        ]),
      );

      expect(component.menuItems().map((i) => i.label)).toEqual(['毛孩資料', '選單管理']);
    });

    it('父節點停用時連同整棵子樹消失，子節點不會跳到第一層', async () => {
      const { component } = await setup(
        of([
          menuRow({ nodeId: 'dir_member', label: '客戶管理', status: 'INACTIVE' }),
          menuRow({ nodeId: 'root_pet', label: '毛孩資料', parentId: 'dir_member', path: '/pet/query' }),
          menuRow({ nodeId: 'root_code', label: '共用代碼', path: '/code/query' }),
        ]),
      );

      expect(component.menuItems().map((i) => i.label)).toEqual(['共用代碼', '選單管理']);
    });

    it('剪枝後沒有子節點的目錄節點一併移除', async () => {
      const { component } = await setup(
        of([
          menuRow({ nodeId: 'dir_member', label: '客戶管理' }),
          menuRow({
            nodeId: 'root_pet',
            label: '毛孩資料',
            parentId: 'dir_member',
            path: '/pet/query',
            status: 'INACTIVE',
          }),
          menuRow({ nodeId: 'root_code', label: '共用代碼', path: '/code/query' }),
        ]),
      );

      expect(component.menuItems().map((i) => i.label)).toEqual(['共用代碼', '選單管理']);
    });

    it('一開始就沒有子節點的空目錄也不顯示', async () => {
      const { component } = await setup(
        of([
          menuRow({ nodeId: 'dir_empty', label: '空目錄' }),
          menuRow({ nodeId: 'root_code', label: '共用代碼', path: '/code/query' }),
        ]),
      );

      expect(component.menuItems().map((i) => i.label)).toEqual(['共用代碼', '選單管理']);
    });
  });

  describe('同層排序', () => {
    it('依 seq 遞增排序', async () => {
      const { component } = await setup(
        of([
          menuRow({ nodeId: 'root_c', label: 'C', path: '/code/query', seq: 3 }),
          menuRow({ nodeId: 'root_a', label: 'A', path: '/pet/query', seq: 1 }),
          menuRow({ nodeId: 'root_b', label: 'B', path: '/member/query', seq: 2 }),
        ]),
      );

      expect(component.menuItems().map((i) => i.label)).toEqual(['A', 'B', 'C', '選單管理']);
    });

    it('seq 相同時依 nodeId 遞增排序', async () => {
      const { component } = await setup(
        of([
          menuRow({ nodeId: 'root_z', label: 'Z', path: '/code/query', seq: 1 }),
          menuRow({ nodeId: 'root_a', label: 'A', path: '/pet/query', seq: 1 }),
        ]),
      );

      expect(component.menuItems().map((i) => i.label)).toEqual(['A', 'Z', '選單管理']);
    });

    it('子節點也依 seq 排序', async () => {
      const { component } = await setup(
        of([
          menuRow({ nodeId: 'dir_member', label: '客戶管理' }),
          menuRow({ nodeId: 'root_pet', label: '毛孩資料', parentId: 'dir_member', path: '/pet/query', seq: 2 }),
          menuRow({ nodeId: 'root_member', label: '會員資料', parentId: 'dir_member', path: '/member/query', seq: 1 }),
        ]),
      );

      expect(component.menuItems()[0].children?.map((c) => c.label)).toEqual(['會員資料', '毛孩資料']);
    });
  });

  describe('逃生門', () => {
    it('API 回空陣列時注入選單管理入口', async () => {
      const { component } = await setup(of([]));

      expect(component.menuItems().map((i) => i.path)).toEqual(['/menu/query']);
    });

    it('全部節點都被剪掉時注入選單管理入口', async () => {
      const { component } = await setup(
        of([menuRow({ nodeId: 'root_code', path: '/code/query', status: 'INACTIVE' })]),
      );

      expect(component.menuItems().map((i) => i.path)).toEqual(['/menu/query']);
    });

    it('API 失敗時注入選單管理入口', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => undefined);
      const { component } = await setup(throwError(() => new Error('network down')));

      expect(component.menuItems().map((i) => i.path)).toEqual(['/menu/query']);
    });

    it('樹中已有選單管理節點時，不重複注入', async () => {
      const { component } = await setup(of([menuRow({ nodeId: 'root_menu', label: '選單管理', path: '/menu/query' })]));

      expect(component.menuItems().map((i) => i.path)).toEqual(['/menu/query']);
    });

    it('樹中找不到選單管理節點時，附加在第一層最後，不影響既有節點', async () => {
      const { component } = await setup(of([menuRow({ nodeId: 'root_pet', label: '毛孩資料', path: '/pet/query' })]));

      expect(component.menuItems().map((i) => i.path)).toEqual(['/pet/query', '/menu/query']);
    });

    it('真正的選單管理節點 path 被改掉時，仍以 nodeId 判斷已存在，不重複注入撞名節點', async () => {
      const { component } = await setup(
        of([menuRow({ nodeId: 'root_menu', label: '選單管理', path: '/other/query' })]),
      );

      const tree = component.menuItems();
      expect(tree.map((i) => i.nodeId)).toEqual(['root_menu']);
      expect(tree[0].path).toBe('/other/query');
    });
  });

  describe('導航時開分頁', () => {
    const petMenu = () => of([menuRow({ nodeId: 'root_pet', label: '毛孩資料', path: '/pet/query' })]);

    it('導航到選單項目的路徑時加入該分頁', async () => {
      await setup(petMenu());
      const tabService = TestBed.inject(TabService);
      jest.mocked(tabService.addTab).mockClear();

      await TestBed.inject(Router).navigateByUrl('/pet/query');

      expect(tabService.addTab).toHaveBeenCalledWith(expect.objectContaining({ path: '/pet/query' }));
    });

    it('元件銷毀後導航不再加分頁（登出後舊實例不殘留訂閱）', async () => {
      const { fixture } = await setup(petMenu());
      const tabService = TestBed.inject(TabService);
      fixture.destroy();
      jest.mocked(tabService.addTab).mockClear();

      await TestBed.inject(Router).navigateByUrl('/pet/query');

      expect(tabService.addTab).not.toHaveBeenCalled();
    });
  });

  describe('分頁標題', () => {
    it('只以第一個 ( 拆開，名稱本身含括號時保留完整名稱', async () => {
      const { component } = await setup(of([]));
      expect(component.splitTabLabel('品種(柴犬(小型))')).toEqual({ prefix: '品種', suffix: '柴犬(小型))' });
    });

    it('名稱沒有括號時照常拆成前綴與名稱', async () => {
      const { component } = await setup(of([]));
      expect(component.splitTabLabel('品種(柴犬)')).toEqual({ prefix: '品種', suffix: '柴犬)' });
    });

    it('標題沒有 ( 時回傳 null', async () => {
      const { component } = await setup(of([]));
      expect(component.splitTabLabel('品種管理')).toBeNull();
    });

    it('畫面顯示完整的分頁標題', async () => {
      const tab: TabItem = { label: '品種(柴犬(小型))', icon: 'edit_note', path: '/species/1', type: 'edit' };
      const { fixture } = await setup(of([]), [tab]);
      expect(fixture.nativeElement.textContent).toContain('品種(柴犬(小型))');
    });
  });
});
