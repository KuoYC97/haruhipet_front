import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { TranslateModule } from '@ngx-translate/core';

import { SidebarComponent, SidebarItem } from './sidebar';
import { SidebarService } from '../../../core/services/sidebar/sidebar.service';

const MENU_TREE: SidebarItem[] = [
  {
    nodeId: 'dir_member',
    label: '客戶管理',
    icon: 'people',
    path: null,
    children: [
      { nodeId: 'root_member', label: '會員資料', icon: 'person', path: '/member/query', type: 'query' },
      { nodeId: 'root_pet', label: '毛孩資料', icon: 'pets', path: '/pet/query', type: 'query' },
    ],
  },
  { nodeId: 'root_menu', label: '選單管理', icon: 'menu', path: '/menu/query', type: 'query' },
];

/** 顯示名稱相同、nodeId 不同的兩個目錄——label 沒有唯一約束，實際資料建得出來 */
const SAME_LABEL_TREE: SidebarItem[] = [
  {
    nodeId: 'dir_a',
    label: '設定',
    icon: 'folder',
    path: null,
    children: [{ nodeId: 'root_a', label: 'A 頁', icon: 'list', path: '/a/query', type: 'query' }],
  },
  {
    nodeId: 'dir_b',
    label: '設定',
    icon: 'folder',
    path: null,
    children: [{ nodeId: 'root_b', label: 'B 頁', icon: 'list', path: '/b/query', type: 'query' }],
  },
];

describe('SidebarComponent', () => {
  let fixture: ComponentFixture<SidebarComponent>;
  let sidebarService: SidebarService;
  let router: Router;

  /** 側邊欄內所有可點擊的選單項目顯示名稱（按鈕內的 label span，不含圖示名稱） */
  function visibleItems(): string[] {
    const buttons: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('nav button'));
    return buttons.map((b) => b.querySelector('span')?.textContent?.trim() ?? '');
  }

  function clickItem(text: string): void {
    const buttons: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('nav button'));
    const target = buttons.find((b) => b.textContent?.includes(text));
    target?.click();
    fixture.detectChanges();
  }

  function clickItemAt(index: number): void {
    const buttons: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('nav button'));
    buttons[index]?.click();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SidebarComponent, TranslateModule.forRoot(), NoopAnimationsModule],
      providers: [provideRouter([])],
    }).compileComponents();

    sidebarService = TestBed.inject(SidebarService);
    router = TestBed.inject(Router);
    jest.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture = TestBed.createComponent(SidebarComponent);
    fixture.componentRef.setInput('items', MENU_TREE);
    sidebarService.isOpen.set(true);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('預設只顯示第一層，子項目收合', () => {
    expect(visibleItems()).toEqual(['客戶管理', '選單管理']);
  });

  it('點目錄節點展開子項目，再點一次收合', () => {
    clickItem('客戶管理');
    expect(visibleItems()).toEqual(['客戶管理', '會員資料', '毛孩資料', '選單管理']);

    clickItem('客戶管理');
    expect(visibleItems()).toEqual(['客戶管理', '選單管理']);
  });

  it('點目錄節點不會導頁，也不會關閉側邊欄', () => {
    clickItem('客戶管理');

    expect(router.navigate).not.toHaveBeenCalled();
    expect(sidebarService.isOpen()).toBe(true);
  });

  it('點葉節點導向該路徑並關閉側邊欄', () => {
    clickItem('選單管理');

    expect(router.navigate).toHaveBeenCalledWith(['/menu/query'], { queryParams: undefined });
    expect(sidebarService.isOpen()).toBe(false);
  });

  it('點子項目導向該路徑並關閉側邊欄', () => {
    clickItem('客戶管理');
    clickItem('會員資料');

    expect(router.navigate).toHaveBeenCalledWith(['/member/query'], { queryParams: undefined });
    expect(sidebarService.isOpen()).toBe(false);
  });

  it('目錄節點以 aria-expanded 揭露展開狀態，葉節點不帶該屬性', () => {
    const [dir, leaf]: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('nav button'));
    expect(dir.getAttribute('aria-expanded')).toBe('false');
    expect(leaf.hasAttribute('aria-expanded')).toBe(false);

    clickItem('客戶管理');
    expect(fixture.nativeElement.querySelector('nav button').getAttribute('aria-expanded')).toBe('true');
  });

  describe('顯示名稱重複的目錄', () => {
    beforeEach(() => {
      fixture.componentRef.setInput('items', SAME_LABEL_TREE);
      fixture.detectChanges();
    });

    it('各自獨立展開，不會連動', () => {
      clickItemAt(0);

      expect(visibleItems()).toEqual(['設定', 'A 頁', '設定']);
    });

    it('不會產生 NG0955 重複 track key 警告', () => {
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);

      clickItemAt(0);
      clickItemAt(2);

      expect(warn.mock.calls.flat().join(' ')).not.toContain('NG0955');
      warn.mockRestore();
    });
  });

  it('收合時整個面板移出鍵盤焦點序（inert），展開時解除', () => {
    sidebarService.isOpen.set(false);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('aside').hasAttribute('inert')).toBe(true);

    sidebarService.isOpen.set(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('aside').hasAttribute('inert')).toBe(false);
  });

  it('遮罩只在展開時存在，點擊後關閉側邊欄', () => {
    const backdrop: HTMLButtonElement = fixture.nativeElement.querySelector('.sidebar-backdrop');
    expect(backdrop).toBeTruthy();

    backdrop.click();
    fixture.detectChanges();

    expect(sidebarService.isOpen()).toBe(false);
    expect(fixture.nativeElement.querySelector('.sidebar-backdrop')).toBeNull();
  });
});
