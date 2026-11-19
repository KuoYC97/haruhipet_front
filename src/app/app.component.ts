import { DOCUMENT } from '@angular/common';
import { Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterOutlet } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent {
  title = 'haruhipet_angular';
  private document = inject(DOCUMENT);

  constructor(private translate: TranslateService) {
    // 切換語系時同步 <html lang>，讀屏軟體與瀏覽器字形選擇依此判斷語言
    this.translate.onLangChange.pipe(takeUntilDestroyed()).subscribe({
      next: ({ lang }) => (this.document.documentElement.lang = lang),
      error: (err: unknown) => console.error('Lang change error:', err),
    });

    this.translate.setDefaultLang('zh-TW');
    this.translate.use('zh-TW');
  }
}
