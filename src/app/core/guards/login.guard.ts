import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { LoginService } from '../../core/services/login/login.service';
import { map } from 'rxjs/operators';

export const loginGuard: CanActivateFn = () => {
  const router = inject(Router);
  const loginService = inject(LoginService);

  /*
    若能成功取得登入資訊(有值)，代表是在登入狀態
    登入資訊由token解析而成
  */
  return loginService.getInfo().pipe(
    map((isAuthenticated) => {
      if (isAuthenticated) {
        return true;
      } else {
        return router.parseUrl('/login');
      }
    }),
  );
};
