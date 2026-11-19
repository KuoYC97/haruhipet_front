import { Injectable, signal } from '@angular/core';

/**
 * 側邊選單狀態管理服務 (SidebarService)
 *
 * 負責全域管理應用程式側邊選單 (Sidebar) 的展開與收合狀態。
 * 狀態使用 Angular Signal (`isOpen`) 進行管理，提供單向資料流，並支援快速切換 (`toggle()`)。
 *
 * @example
 * ```typescript
 * import { Component, inject } from '@angular/core';
 * import { SidebarService } from '@core/services/sidebar/sidebar.service';
 *
 * @Component({
 *   template: `
 *     <!-- 根據狀態切換樣式 -->
 *     <aside [class.expanded]="sidebar.isOpen()">...</aside>
 *     <button (click)="sidebar.toggle()">切換選單</button>
 *   `
 * })
 * export class LayoutComponent {
 *   sidebar = inject(SidebarService);
 * }
 * ```
 */
@Injectable({ providedIn: 'root' })
export class SidebarService {
  isOpen = signal(false);

  toggle() {
    this.isOpen.update((v) => !v);
  }
}
