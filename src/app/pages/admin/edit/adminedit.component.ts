import { Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable, of } from 'rxjs';
import { CommonModule } from '@angular/common';
import { EditBarComponent } from '../../../shared/edit/edit-bar/edit-bar';
import { FormFieldComponent } from '../../../shared/edit/forms/form-field/form-field';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { LayoutComponent } from '../../../shared/layout/layout';
import { EditSuper } from '../../../core/super/edit/edit-super';
import { LoginService } from '../../../core/services/login/login.service';
import { AdminEntity, adminFormGroup } from '../../../models/admin.model';

@Component({
  selector: 'app-adminedit',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCheckboxModule,
    FormFieldComponent,
    MatSlideToggleModule,
    EditBarComponent,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    LayoutComponent,
  ],
  templateUrl: './adminedit.component.html',
  styleUrl: './adminedit.component.scss',
})
export class AdminEditComponent extends EditSuper<AdminEntity> implements OnInit {
  protected override statusSubject = '此管理員';

  form = adminFormGroup(this.fb);

  /** 密碼預設以圓點遮蔽，按眼睛圖示才顯示明文 */
  hidePassword = signal(true);

  private loginService = inject(LoginService);

  /** 目前載入的這筆管理員的 pk */
  private loadedPk = signal<string | null>(null);

  /** 正在編輯自己的帳號：改密碼後既有登入會失效。以 pk 比對，自己改過帳號名稱也認得出來 */
  isEditingSelf = computed(() => {
    const myPk = this.loginService.userInfo()?.pk;
    return this.mode() === 'm' && !!myPk && myPk === this.loadedPk();
  });

  constructor() {
    super();
    // 密碼只有新增時必填；編輯留空表示不修改（後端沿用原密碼）
    effect(() => {
      const pwd = this.form.controls.pwd;
      if (this.mode() === 'a') {
        pwd.addValidators(Validators.required);
      } else {
        pwd.removeValidators(Validators.required);
      }
      pwd.updateValueAndValidity({ emitEvent: false });
    });
  }

  /** 改自己的密碼時，存檔確認框額外提醒：存檔後既有登入會失效，需要重新登入 */
  protected override saveConfirmMessage(): Observable<string> {
    const changingOwnPassword = this.isEditingSelf() && !!this.form.controls.pwd.value?.trim();
    return of(changingOwnPassword ? '修改自己的密碼後，需要重新登入。確定要儲存變更嗎？' : '確定要儲存變更嗎？');
  }

  /** 後端不回傳密碼；存檔後把畫面上輸入的密碼清空、並改回遮蔽，不留在表單裡 */
  protected override setFormData(res: AdminEntity): void {
    super.setFormData(res);
    this.loadedPk.set(res.pk ?? null);
    this.form.controls.pwd.reset(null);
    this.hidePassword.set(true);
  }
}
