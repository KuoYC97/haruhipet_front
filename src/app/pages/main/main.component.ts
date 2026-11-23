import { Component, DestroyRef, inject, OnInit, ViewEncapsulation, effect, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterOutlet, RouterLink, RouterLinkActive, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatButtonModule } from '@angular/material/button';
import { TranslateModule } from '@ngx-translate/core';
import { SidebarComponent, SidebarItem } from './sidebar/sidebar';
import { HeaderComponent } from './header/header';
import { TabService, TabItem } from '../../core/services/tab/tab.service';
import { MatTabsModule } from '@angular/material/tabs';
import { MatDividerModule } from '@angular/material/divider';
import { MenuEntity } from '../../models/menu.model';
import { MenuOptionsService } from '../../core/services/menu/menu-options.service';

/** 建樹過程用的中間型別，帶著 SidebarItem 沒有的 status／seq／nodeId 供剪枝與排序 */
interface MenuNode extends MenuEntity {
  children: MenuNode[];
}

/** 逃生門：選單資料建錯時避免整個系統失去入口（見 docs/specs/menu/menu.md C 區第 4 點） */
const FALLBACK_MENU_PATH = '/menu/query';
const FALLBACK_MENU_ITEM: SidebarItem = {
  nodeId: 'root_menu',
  label: '選單管理',
  icon: 'menu',
  path: FALLBACK_MENU_PATH,
  type: 'query',
};

@Component({
  selector: 'app-main',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    CommonModule,
    MatIconModule,
    MatMenuModule,
    MatButtonModule,
    MatDividerModule,
    SidebarComponent,
    HeaderComponent,
    MatTabsModule,
    TranslateModule,
  ],
  templateUrl: './main.component.html',
  styleUrl: './main.component.scss',
  encapsulation: ViewEncapsulation.None, // 開啟樣式穿透
  host: { class: 'app-main' }, // 鎖定範圍至 .app-main，防止污染全域
})
export class MainComponent implements OnInit {
  private tabService = inject(TabService);
  private router = inject(Router);
  private menuOptions = inject(MenuOptionsService);
  private destroyRef = inject(DestroyRef);

  menuItems = signal<SidebarItem[]>([]);

  constructor() {
    this.menuOptions.all().subscribe({
      next: (res) => {
        const items = this.buildMenuTree(res ?? []);
        this.menuItems.set(this.withFallbackMenuEntry(items));
        this.updateOpenedTabs();
      },
      error: (err) => {
        console.error('Menu fetch error:', err);
        this.menuItems.set([FALLBACK_MENU_ITEM]);
      },
    });

    effect(() => {
      if (this.menuItems().length > 0) {
        // 只依賴 menuItems；addTab 內讀取 openedTabs 若被追蹤，關閉頁籤時會在導航完成前把它加回去
        untracked(() => this.updateOpenedTabs());
      }
    });
  }

  ngOnInit() {
    // 登出時本元件銷毀、重新登入再建立；不退訂的話舊實例會以舊選單繼續加分頁
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.updateOpenedTabs();
      });
  }

  get openedTabs(): TabItem[] {
    return this.tabService.openedTabs();
  }

  private buildMenuTree(menuList: MenuEntity[]): SidebarItem[] {
    const nodeMap = new Map<string, MenuNode>(menuList.map((m) => [m.nodeId, { ...m, children: [] }]));
    const roots: MenuNode[] = [];

    nodeMap.forEach((node) => {
      const parent = node.parentId ? nodeMap.get(node.parentId) : undefined;

      if (parent) {
        parent.children.push(node);
      } else {
        roots.push(node);
      }
    });

    return this.toSidebarItems(roots);
  }

  /** 剪掉停用子樹 → 移除剪枝後變空的目錄節點 → 同層依 seq、nodeId 遞增排序 */
  private toSidebarItems(nodes: MenuNode[]): SidebarItem[] {
    const items: SidebarItem[] = [];
    const sorted = [...nodes].sort((a, b) => a.seq - b.seq || a.nodeId.localeCompare(b.nodeId));

    for (const node of sorted) {
      if (node.status !== 'ACTIVE') continue;

      const children = this.toSidebarItems(node.children);
      const isDirectory = !node.path;

      if (isDirectory && children.length === 0) continue;

      items.push({
        nodeId: node.nodeId,
        label: node.label,
        icon: node.icon,
        path: node.path,
        type: node.type,
        children,
      });
    }

    return items;
  }

  /** 剪枝並移除空目錄後，樹中（含子節點）找不到選單管理節點時，附加在第一層最後 */
  private withFallbackMenuEntry(items: SidebarItem[]): SidebarItem[] {
    if (this.containsFallbackMenuEntry(items)) return items;
    return [...items, FALLBACK_MENU_ITEM];
  }

  /**
   * 同時比對 path 與 nodeId：即使真正的選單管理節點（nodeId 固定為 root_menu）
   * 被改成別的 path，也不會跟寫死的逃生門節點撞上相同 nodeId——side bar 的 @for
   * 以 nodeId 追蹤，撞名會讓 Angular 丟出 NG0955。
   * 選單固定兩層（見 menuedit.component.ts 的 parentOptions 注解），故只查第一層與其直接子節點，不遞迴。
   */
  private containsFallbackMenuEntry(items: SidebarItem[]): boolean {
    const isFallback = (item: SidebarItem) =>
      item.nodeId === FALLBACK_MENU_ITEM.nodeId || item.path === FALLBACK_MENU_PATH;
    return items.some((item) => isFallback(item) || (item.children ?? []).some(isFallback));
  }

  private findMenuItemByPath(items: SidebarItem[], url: string): SidebarItem | undefined {
    for (const item of items) {
      if (item.path && url.startsWith(item.path)) {
        return item;
      }
      if (item.children && item.children.length > 0) {
        const found = this.findMenuItemByPath(item.children, url);
        if (found) return found;
      }
    }
    return undefined;
  }

  private updateOpenedTabs() {
    const currentUrl = this.router.url.split('?')[0];
    const matchedItem = this.findMenuItemByPath(this.menuItems(), currentUrl);

    if (matchedItem && matchedItem.path) {
      this.tabService.addTab({
        label: matchedItem.label,
        icon: matchedItem.icon,
        path: matchedItem.path,
        time: Date.now(),
        type: matchedItem.type ?? null,
      });
    }
  }

  /** 分頁標題「前綴(名稱)」只以第一個 `(` 拆開，名稱本身含括號時不被截斷；沒有 `(` 回傳 null */
  splitTabLabel(label: string): { prefix: string; suffix: string } | null {
    const index = label.indexOf('(');
    return index === -1 ? null : { prefix: label.slice(0, index), suffix: label.slice(index + 1) };
  }

  canCloseTab(tab: TabItem): boolean {
    return tab.type !== 'edit' || tab.queryParams?.['mode'] === 'b';
  }

  closeTab(event: Event, url: string) {
    event.preventDefault();
    event.stopPropagation();
    this.tabService.closeTab(url);
  }

  /** 鍵盤聚焦分頁時按 Delete 關閉；不可關閉的分頁（編輯中）不處理 */
  onTabDelete(event: Event, tab: TabItem) {
    if (this.canCloseTab(tab)) {
      this.closeTab(event, tab.path);
    }
  }
}
