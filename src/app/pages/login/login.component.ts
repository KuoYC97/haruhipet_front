import { Component, signal, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { LoginService } from '../../core/services/login/login.service';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule],
  templateUrl: './login.component.html',
  styles: [
    `
      @use '@angular/material' as mat;
      @reference "tailwindcss";

      .login-page {
        @apply flex min-h-screen items-center justify-center bg-gray-50 p-4;
      }

      /* 平面線框面板，與 k-form 同一套外框與圓角 */
      .login-panel {
        @apply w-full max-w-sm rounded-xl border bg-white px-8 py-12;
        border-color: var(--k-panel-border-color);
      }

      .login-head {
        @apply mb-10 flex flex-col items-center gap-2 text-center;
      }

      .login-logo {
        @apply mb-4;
      }

      .login-title {
        @apply m-0 text-2xl font-bold text-gray-800;
      }

      .login-subtitle {
        @apply m-0 text-sm text-gray-600;
      }

      .login-form {
        @apply flex flex-col gap-4;
      }

      .field-icon {
        @apply mr-3 text-gray-400;
      }

      /* 登入頁唯一的動作，維持實心（DESIGN.md 記載的例外） */
      .submit-btn {
        @apply mt-6 w-full;
        @include mat.button-overrides(
          (
            filled-container-color: #0369a1,
            filled-label-text-color: #ffffff,
            filled-container-shape: 12px,
            filled-container-height: 40px,
          )
        );
      }
    `,
  ],
})
export class LoginComponent implements OnInit {
  private loginService = inject(LoginService);
  private router = inject(Router);

  account = signal('');
  password = signal('');
  hidePassword = signal(true);
  isLoading = signal(false);

  ngOnInit(): void {
    this.loginService.getInfo().subscribe({
      next: (isAuth) => {
        if (isAuth) {
          this.router.navigate(['/']);
        }
      },
      error: (err) => console.error('Login info error:', err),
    });
  }

  onLogin() {
    const credentials = {
      account: this.account(),
      password: this.password(),
    };

    if (!credentials.account || !credentials.password) return;

    this.isLoading.set(true);

    this.loginService
      .login(credentials)
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: () => {
          this.router.navigate(['/']);
        },
        // 錯誤訊息（含 401 的「帳號或密碼錯誤」）由 ApiService 顯示後端 detail
        error: (err) => console.error('Login error:', err),
      });
  }
}
