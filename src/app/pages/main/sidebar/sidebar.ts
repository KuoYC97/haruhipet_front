import { CommonModule } from '@angular/common';
import { Component, inject, input, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { SidebarService } from '../../../core/services/sidebar/sidebar.service';

@Component({
  selector: 'app-sidebar',
  imports: [CommonModule, MatIconModule, TranslateModule],
  host: { class: 'relative shrink-0 h-screen transition-all duration-200' },
  template: `
    <!--側邊欄遮罩層-->
    @if (sidebarService.isOpen()) {
      <button
        type="button"
        class="sidebar-backdrop"
        [attr.aria-label]="'common.close' | translate"
        (click)="sidebarService.toggle()"
      ></button>
    }

    <aside
      class="sidebar-panel"
      [class.is-open]="sidebarService.isOpen()"
      [attr.inert]="sidebarService.isOpen() ? null : ''"
    >
      <div class="sidebar-header">
        <span class="sidebar-title">{{ 'common.menu' | translate }}</span>
      </div>

      <nav class="sidebar-nav">
        @for (item of items(); track item.nodeId) {
          <button
            type="button"
            class="sidebar-item"
            [attr.aria-expanded]="item.children?.length ? isExpanded(item) : null"
            (click)="onItemClick(item)"
          >
            <mat-icon class="item-icon">{{ item.icon }}</mat-icon>
            <span class="item-label">{{ item.label | translate }}</span>
            @if (item.children && item.children.length > 0) {
              <mat-icon class="expand-icon" [class.is-expanded]="isExpanded(item)">expand_more</mat-icon>
            }
          </button>

          @if (item.children && isExpanded(item)) {
            <div class="sub-menu">
              @for (sub of item.children; track sub.nodeId) {
                <button type="button" class="sub-menu-item" (click)="onItemClick(sub, $event)">
                  <mat-icon class="sub-item-icon">{{ sub.icon || 'chevron_right' }}</mat-icon>
                  <span class="sub-item-label">{{ sub.label | translate }}</span>
                </button>
              }
            </div>
          }
        }
      </nav>
    </aside>
  `,
  styles: [
    `
      @reference "tailwindcss";

      .sidebar-backdrop {
        @apply fixed inset-0 z-40 bg-black/20;
      }

      .sidebar-panel {
        @apply fixed top-0 left-0 z-50;
        @apply flex flex-col overflow-hidden;
        @apply w-0 h-screen;
        /* 與首頁總數、月曆選取同一個 cyan-700；陰影屬浮層，保留 */
        @apply bg-cyan-700 text-white;
        @apply shadow-2xl transition-all duration-200;

        &.is-open {
          @apply w-64;
        }
      }

      .sidebar-header {
        @apply flex shrink-0 items-center;
        @apply h-11 px-4;
        @apply border-b border-cyan-600;

        .sidebar-title {
          @apply text-lg font-bold;
        }
      }

      .sidebar-nav {
        @apply flex-1 pt-2 overflow-y-auto;
      }

      .sidebar-item {
        @apply flex w-full items-center gap-2;
        @apply h-10 px-4 my-2;
        @apply cursor-pointer overflow-hidden text-left;
        @apply transition-colors duration-200 hover:bg-cyan-600;

        .item-icon {
          @apply flex items-center shrink-0 text-2xl;
        }

        .item-label {
          @apply flex-1 text-base whitespace-nowrap overflow-hidden;
        }

        .expand-icon {
          @apply shrink-0 transition-transform duration-200;

          &.is-expanded {
            @apply rotate-180;
          }
        }
      }

      .sub-menu {
        /* 疊一層白色，展開區比主選單亮一階 */
        @apply bg-white/10 py-1;
      }

      .sub-menu-item {
        @apply flex w-full items-center gap-[6px];
        @apply h-10 pl-11;
        @apply cursor-pointer text-left;
        @apply transition-colors duration-200 hover:bg-white/20;

        .sub-item-icon {
          @apply flex items-center;
          @apply shrink-0 text-[22px];
        }

        .sub-item-label {
          @apply font-medium whitespace-nowrap overflow-hidden;
        }
      }
    `,
  ],
})
export class SidebarComponent {
  items = input<SidebarItem[]>([]);

  protected sidebarService = inject(SidebarService);
  protected router = inject(Router);

  private expandedKeys = signal<string[]>([]);

  isExpanded(item: SidebarItem): boolean {
    return this.expandedKeys().includes(item.nodeId);
  }

  onItemClick(item: SidebarItem, event?: MouseEvent): void {
    event?.stopPropagation();

    if (item.children && item.children.length > 0) {
      const key = item.nodeId;
      this.expandedKeys.update((keys) => (keys.includes(key) ? keys.filter((k) => k !== key) : [...keys, key]));
    } else if (item.path) {
      this.router.navigate([item.path], { queryParams: item.queryParams });
      this.sidebarService.toggle();
    }
  }
}

export interface SidebarItem {
  nodeId: string;
  label: string;
  path?: string | null;
  icon: string;
  type?: string | null;
  queryParams?: Record<string, unknown>;
  children?: SidebarItem[];
}
