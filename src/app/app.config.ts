import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { routes } from './app.routes';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { PRIMENG_ZH_TW, provideAppDateLocale } from './core/services/date-locale/date-locale';
import { providePrimeNG } from 'primeng/config';
import Aura from '@primeng/themes/aura';
import { definePreset } from '@primeng/themes';
import { authInterceptor } from './auth.interceptor';
import { provideGraphQl } from './core/services/graphql/apollo.config';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTranslateHttpLoader } from '@ngx-translate/http-loader';

const HaruhiPreset = definePreset(Aura, {
  semantic: {
    primary: Object.fromEntries(
      [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950].map((shade) => [shade, `{sky.${shade}}`]),
    ),
    // 主色取 700（#0369a1）：sky.500 在白底對比不足 3:1
    colorScheme: {
      light: {
        primary: {
          color: '{primary.700}',
          contrastColor: '#ffffff',
          hoverColor: '{primary.800}',
          activeColor: '{primary.900}',
        },
      },
    },
  },
});

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideHttpClient(
      withInterceptors([authInterceptor]), // 關鍵：把攔截器掛上去
    ),
    provideGraphQl(),
    provideAnimationsAsync(),
    provideAppDateLocale(),
    // 主色改 sky 色系對齊 --k-input-focus-color；darkModeSelector: false 不跟隨系統深色模式
    providePrimeNG({
      theme: { preset: HaruhiPreset, options: { darkModeSelector: false } },
      translation: PRIMENG_ZH_TW,
    }),
    provideTranslateService({
      defaultLanguage: 'zh-TW',
    }),
    provideTranslateHttpLoader({
      prefix: './i18n/',
      suffix: '.json',
    }),
  ],
};
