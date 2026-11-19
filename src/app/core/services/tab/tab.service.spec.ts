import { TestBed } from '@angular/core/testing';
import { TabService, TabItem } from './tab.service';
import { Router } from '@angular/router';

describe('TabService', () => {
  let service: TabService;
  let mockRouter: { url: string; navigate: jest.Mock };
  const STORAGE_KEY = 'opened_tabs';

  beforeEach(() => {
    mockRouter = {
      url: '/home',
      navigate: jest.fn(),
    };

    // Mock sessionStorage
    const store: Record<string, string> = {};
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation((key) => store[key] || null);
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation((key, value) => {
      store[key] = value;
    });
    jest.spyOn(Storage.prototype, 'removeItem').mockImplementation((key) => {
      delete store[key];
    });

    TestBed.configureTestingModule({
      providers: [TabService, { provide: Router, useValue: mockRouter }],
    });

    service = TestBed.inject(TabService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('應該成功建立服務，且預設從 sessionStorage 讀取資料', () => {
    expect(service).toBeTruthy();
    expect(service.openedTabs()).toEqual([]);
  });

  describe('新增分頁 (addTab)', () => {
    it('當分頁不存在時，應成功新增', () => {
      const newTab: TabItem = { path: '/page1', label: 'Page 1', icon: 'icon1', type: 'query' };
      service.addTab(newTab);

      expect(service.openedTabs().length).toBe(1);
      expect(service.openedTabs()[0]).toEqual(newTab);
    });

    it('當分頁已存在時，不應重複新增', () => {
      const tab1: TabItem = { path: '/page1', label: 'Page 1', icon: 'icon1', type: 'query' };
      service.addTab(tab1);
      service.addTab(tab1); // 再次新增相同的 path

      expect(service.openedTabs().length).toBe(1);
    });
  });

  describe('開啟編輯頁 (openEditTab)', () => {
    it('新增 edit 分頁並導向該頁，預設檢視模式', () => {
      service.openEditTab('/pet/p1', '毛孩資料(小白)');

      expect(service.openedTabs()[0]).toMatchObject({
        path: '/pet/p1',
        label: '毛孩資料(小白)',
        type: 'edit',
        queryParams: { mode: 'b' },
      });
      expect(mockRouter.navigate).toHaveBeenCalledWith(['/pet/p1'], { queryParams: { mode: 'b' } });
    });
  });

  describe('更新分頁 (updateTab)', () => {
    it('應能局部更新已存在的分頁資料', () => {
      const tab: TabItem = { path: '/page1', label: 'Page 1', icon: 'icon1', type: 'query' };
      service.addTab(tab);

      service.updateTab('/page1', { backupdata: { id: 99 }, label: 'Updated Page' });

      const updatedTabs = service.openedTabs();
      expect(updatedTabs[0].label).toBe('Updated Page');
      expect(updatedTabs[0].backupdata).toEqual({ id: 99 });
    });

    it('更新不存在的分頁時，不應產生錯誤與變更', () => {
      const tab: TabItem = { path: '/page1', label: 'Page 1', icon: 'icon1', type: 'query' };
      service.addTab(tab);

      service.updateTab('/not-exist', { label: 'Should Not Work' });

      const tabs = service.openedTabs();
      expect(tabs[0].label).toBe('Page 1'); // 不受影響
    });
  });

  describe('清除分頁 (clearTabs)', () => {
    it('應清空所有分頁，並移除 sessionStorage', () => {
      service.addTab({ path: '/page1', label: 'P1', icon: 'i', type: 'query' });
      expect(service.openedTabs().length).toBe(1);

      service.clearTabs();

      expect(service.openedTabs().length).toBe(0);
      expect(sessionStorage.removeItem).toHaveBeenCalledWith(STORAGE_KEY);
    });
  });

  describe('關閉分頁 (closeTab)', () => {
    it('關閉非當前所在分頁時，僅移除陣列內容，不觸發路由跳轉', () => {
      service.addTab({ path: '/page1', label: 'P1', icon: 'i', type: 'query' });
      service.addTab({ path: '/page2', label: 'P2', icon: 'i', type: 'query' });

      mockRouter.url = '/page1'; // 當前在 page1

      service.closeTab('/page2'); // 關閉 page2

      expect(service.openedTabs().length).toBe(1);
      expect(service.openedTabs()[0].path).toBe('/page1');
      expect(mockRouter.navigate).not.toHaveBeenCalled();
    });

    it('關閉當前所在分頁時，若左邊有分頁，應跳轉至鄰近分頁 (前一個)', () => {
      service.addTab({ path: '/page1', label: 'P1', icon: 'i', type: 'query' });
      service.addTab({ path: '/page2', label: 'P2', icon: 'i', type: 'query', queryParams: { id: 1 } });

      mockRouter.url = '/page2'; // 當前在 page2

      service.closeTab('/page2'); // 關閉自己

      expect(service.openedTabs().length).toBe(1);
      expect(mockRouter.navigate).toHaveBeenCalledWith(['/page1'], { queryParams: undefined });
    });

    it('關閉當前所在分頁時，若已無其他分頁，應跳轉至根路徑 (/)', () => {
      service.addTab({ path: '/page1', label: 'P1', icon: 'i', type: 'query' });

      mockRouter.url = '/page1'; // 當前在 page1

      service.closeTab('/page1'); // 關閉唯一的分頁

      expect(service.openedTabs().length).toBe(0);
      expect(mockRouter.navigate).toHaveBeenCalledWith(['/']);
    });

    it('關閉不存在的分頁，不應有任何動作', () => {
      service.addTab({ path: '/page1', label: 'P1', icon: 'i', type: 'query' });

      service.closeTab('/not-exist');

      expect(service.openedTabs().length).toBe(1);
      expect(mockRouter.navigate).not.toHaveBeenCalled();
    });
  });

  describe('Effect 測試', () => {
    it('當 openedTabs 變更時，應透過 effect 自動寫入 sessionStorage', () => {
      // 觸發 addTab 造成 openedTabs 更新
      service.addTab({ path: '/page1', label: 'P1', icon: 'i', type: 'query' });

      // 在測試中必須手動強制刷新 effect
      TestBed.flushEffects();

      expect(sessionStorage.setItem).toHaveBeenCalledWith(STORAGE_KEY, JSON.stringify(service.openedTabs()));
    });
  });
});
