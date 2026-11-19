import { Component, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { UserMenuComponent } from './user-menu/user-menu';
import { SidebarService } from '../../../core/services/sidebar/sidebar.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [MatIconModule, RouterLink, UserMenuComponent],
  host: {
    class: 'block z-20 shadow-sm',
  },
  template: `
    <header class="header-container">
      <button class="menu-btn" (click)="sidebarService.toggle()">
        <mat-icon>{{ sidebarService.isOpen() ? 'menu_open' : 'menu' }}</mat-icon>
      </button>

      <a class="logo-link" routerLink="/main">
        <mat-icon aria-hidden="true">pets</mat-icon>
        <span class="logo-text">HaruHi Pet</span>
      </a>

      <div>
        <app-user-menu></app-user-menu>
      </div>
    </header>
  `,
  styles: [
    `
      @reference "tailwindcss";

      .header-container {
        @apply h-11 flex items-center justify-between bg-white px-4;
      }

      .menu-btn {
        @apply w-8 h-8;
        @apply flex items-center justify-center;
        @apply text-gray-600 bg-transparent hover:bg-gray-100;
        @apply border border-gray-200 shadow-md rounded-lg;
        @apply transition-all duration-200 cursor-pointer;
      }

      .logo-link {
        @apply flex items-center gap-1 rounded cursor-pointer hover:opacity-50 transition-opacity;
        @apply focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-700;

        mat-icon {
          @apply text-cyan-600;
        }

        .logo-text {
          @apply text-xl font-black text-gray-800 tracking-tighter text-nowrap;
        }
      }
    `,
  ],
})
export class HeaderComponent {
  sidebarService = inject(SidebarService);
}
