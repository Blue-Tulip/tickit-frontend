import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export const csrfInterceptor: HttpInterceptorFn = (req, next) => {
  const apiUrl = new URL(environment.apiUrl, window.location.origin);
  const requestUrl = new URL(req.url, window.location.origin);

  // Le token CSRF ne doit jamais être envoyé à un domaine externe.
  const isApiRequest = requestUrl.origin === apiUrl.origin;

  if (!isApiRequest) {
    return next(req);
  }

  const isStateChangingRequest = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method);

  if (!isStateChangingRequest) {
    return next(req);
  }

  const csrfCookie = document.cookie.split('; ').find((cookie) => cookie.startsWith('XSRF-TOKEN='));

  if (!csrfCookie) {
    return next(req);
  }

  const csrfToken = decodeURIComponent(csrfCookie.substring('XSRF-TOKEN='.length));

  return next(
    req.clone({
      setHeaders: {
        'X-XSRF-TOKEN': csrfToken,
      },
    }),
  );
};
