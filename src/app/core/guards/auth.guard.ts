import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthService } from '../services/auth.service';
import { catchError, map, of } from 'rxjs';

export const authGuard: CanActivateFn = (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.ensureSession().pipe(
    map((user) => (user ? true : router.createUrlTree(['/login']))),

    catchError((error) => {
      console.error('Erreur de vérification de session :', error);

      return of(
        router.createUrlTree(['/service-indisponible'], {
          queryParams: {
            returnUrl: state.url,
          },
        }),
      );
    }),
  );
};
