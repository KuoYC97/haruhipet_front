import { Injectable, signal, inject, effect } from '@angular/core';
import { Router } from '@angular/router';

const STORAGE_KEY = 'opened_tabs';

/**
 * 多頁籤管理服務 (TabService)
 *
 * 負責管理系統中的多頁籤 (Tabs) 狀態，包含新增、關閉、更新及清空頁籤。
 * 狀態使用 Angular Signal (`openedTabs`) 進行響應式管理，並透過 `effect` 自動同步至 `sessionStorage`，確保重整後分頁不遺失。
 * 當關閉當前所在頁籤時，會自動計算並導航至鄰近分頁或回到首頁。
 *
 * @example
 * ```typescript
 * import { Component, inject } from '@angular/core';
 * import { TabService, TabItem } from '@core/services/tab/tab.service';
 *
 * @Component({ ... })
 * export class SomeComponent {
 *   private tabService = inject(TabService);
 *
 *   openNewTab() {
 *     const newTab: TabItem = {
 *       label: '會員列表',
 *       icon: 'group',
 *       path: '/memberquery',
 *       type: 'query'
 *     };
 *     this.tabService.addTab(newTab);
 *   }
 * }
 * ```
 */
@Injectable({
  providedIn: 'root',
})
export class TabService {
  private router = inject(Router);
  openedTabs = signal<TabItem[]>(JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '[]'));

  constructor() {
    effect(() => {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(this.openedTabs()));
    });
  }

  addTab(item: TabItem) {
    const tabs = this.openedTabs();
    const isOpenedTab = tabs.some((t) => t.path === item.path);

    if (!isOpenedTab) {
      this.openedTabs.set([...tabs, item]);
    }
  }

  /**
   * 開啟指定模組的編輯分頁並切換過去；已開啟時只切換（`addTab` 以 `path` 判斷）。
   * 供跨模組開啟用，例：會員的毛孩頁籤雙擊開 `/pet/{pk}`。`label` 沿用「{選單名稱}({標題欄位})」格式。
   */
  openEditTab(path: string, label: string, queryParams: Record<string, unknown> = { mode: 'b' }) {
    this.addTab({ label, icon: 'edit_note', path, queryParams, time: Date.now(), type: 'edit' });
    this.router.navigate([path], { queryParams });
  }

  closeTab(path: string) {
    const tabs = this.openedTabs();
    const index = tabs.findIndex((t) => t.path === path);

    if (index === -1) return;

    const closedTab = tabs[index];
    const newTabs = tabs.filter((_, i) => i !== index);

    this.openedTabs.set(newTabs);

    const currentPath = this.router.url.split('?')[0];
    const closedTabPath = closedTab.path;

    if (currentPath === closedTabPath) {
      if (newTabs.length > 0) {
        const nextTab = newTabs[Math.max(0, index - 1)];
        this.router.navigate([nextTab.path], { queryParams: nextTab.queryParams });
      } else {
        this.router.navigate(['/']);
      }
    }
  }

  clearTabs() {
    this.openedTabs.set([]);
    sessionStorage.removeItem(STORAGE_KEY);
  }

  updateTab(path: string, updatedData: Partial<TabItem>) {
    // 回傳新陣列與新物件，不改動前一個 signal 值的內容
    this.openedTabs.update((tabs) => tabs.map((t) => (t.path === path ? { ...t, ...updatedData } : t)));
  }
}

export interface TabItem {
  label: string;
  path: string;
  icon: string;
  type: string | null;
  queryParams?: Record<string, unknown>;
  backupdata?: unknown;
  time?: number;
}
