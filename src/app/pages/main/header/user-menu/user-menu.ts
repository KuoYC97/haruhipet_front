import { Component, inject, signal, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatButtonModule } from '@angular/material/button';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { LoginService } from '../../../../core/services/login/login.service';

@Component({
  selector: 'app-user-menu',
  standalone: true,
  encapsulation: ViewEncapsulation.None,
  imports: [CommonModule, MatIconModule, MatMenuModule, MatButtonModule, TranslateModule],
  template: `
    <button [matMenuTriggerFor]="userMenu" class="trigger-btn">
      <mat-icon>account_circle</mat-icon>
    </button>

    <mat-menu #userMenu="matMenu">
      <div class="info-section">
        @for (item of infoItems(); track item.icon) {
          <div class="info-item">
            <mat-icon>{{ item.icon }}</mat-icon>
            <div class="flex flex-col">
              <span class="title">{{ item.label | translate }}</span>
              <span class="value">{{ item.value }}</span>
            </div>
          </div>
        }
      </div>

      @if (isLanguageSwitchEnabled) {
        <button mat-menu-item (click)="$event.stopPropagation(); isLanguageOpen.set(!isLanguageOpen())">
          <div class="lang-toggle-wrapper">
            <mat-icon class="text-gray-700">language</mat-icon>
            <span>切換語言 / Language</span>
            <mat-icon [class.rotate-180]="isLanguageOpen()">expand_more</mat-icon>
          </div>
        </button>

        @if (isLanguageOpen()) {
          <button mat-menu-item class="sub-option" (click)="changeLang('zh-TW')">繁體中文 (ZH)</button>
          <button mat-menu-item class="sub-option" (click)="changeLang('en')">English (EN)</button>
        }
      }

      <button mat-menu-item class="gap-1" (click)="onLogout()">
        <mat-icon>logout</mat-icon>
        <span>{{ 'user-menu.logout' | translate }}</span>
      </button>
    </mat-menu>
  `,
  styles: [
    `
      @reference "tailwindcss";

      .trigger-btn {
        @apply flex items-center justify-center rounded-full hover:opacity-75 transition-all duration-200;
        mat-icon {
          @apply text-[32px] h-full w-full;
        }
      }

      .info-section {
        @apply flex flex-col gap-2 p-2 m-1 min-w-[240px] border-b border-gray-300;
      }

      .info-item {
        @apply flex items-center gap-2 text-gray-600;

        .title {
          @apply text-xs leading-tight text-gray-500;
        }
        .value {
          @apply text-gray-600 font-semibold;
        }
      }

      .lang-toggle-wrapper {
        @apply flex items-center w-full gap-1;
      }
      .sub-option {
        color: var(--color-gray-500) !important;
        padding-left: 2.5rem !important;
        min-height: 36px !important;
      }
    `,
  ],
})
export class UserMenuComponent {
  private loginService = inject(LoginService);
  translate = inject(TranslateService);

  /** 語言切換停用中。日期元件固定繁中，改為 true 前需先讓日期設定跟隨語言 */
  protected readonly isLanguageSwitchEnabled: boolean = false;
  isLanguageOpen = signal(false);
  userInfo = this.loginService.userInfo;

  infoItems = () => [
    { icon: 'person', label: 'user-menu.user', value: this.userInfo()?.name },
    { icon: 'schedule', label: 'user-menu.login_time', value: this.userInfo()?.loginTime?.substring(0, 16) },
  ];

  changeLang(lang: string) {
    this.translate.use(lang);
  }

  onLogout() {
    this.loginService.logout();
  }
}
