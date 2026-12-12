import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthService } from '../services/auth.service';
import { catchError, map, of } from 'rxjs';

export const guestGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.ensureSession().pipe(
    map((user) => {
      return user ? router.createUrlTree(['/dashboard']) : true;
    }),

    catchError((error) => {
      console.error('Impossible de vérifier la session :', error);

      return of(router.createUrlTree(['/service-indisponible']));
    }),
  );
};
