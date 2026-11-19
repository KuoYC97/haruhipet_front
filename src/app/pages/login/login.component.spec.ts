import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { TranslateModule } from '@ngx-translate/core';
import { HttpErrorResponse } from '@angular/common/http';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of, throwError } from 'rxjs';

import { LoginComponent } from './login.component';
import { LoginService } from '../../core/services/login/login.service';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let mockLoginService: { login: jest.Mock; logout: jest.Mock; getInfo: jest.Mock; clearSession: jest.Mock };

  beforeEach(async () => {
    mockLoginService = {
      login: jest.fn().mockReturnValue(of({})),
      logout: jest.fn(),
      getInfo: jest.fn().mockReturnValue(of(true)),
      clearSession: jest.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [LoginComponent, TranslateModule.forRoot(), NoopAnimationsModule],
      providers: [provideRouter([]), { provide: LoginService, useValue: mockLoginService }],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('登入失敗時不另開 snackBar（訊息由 ApiService 顯示後端 detail），並解除 loading', () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const snackBarOpen = jest.spyOn(fixture.debugElement.injector.get(MatSnackBar), 'open');
    mockLoginService.login.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 401, error: { status: 401, detail: '帳號或密碼錯誤' } })),
    );
    component.account.set('admin');
    component.password.set('wrong');

    component.onLogin();

    expect(snackBarOpen).not.toHaveBeenCalled();
    expect(component.isLoading()).toBe(false);
  });
});
