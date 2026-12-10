import { HttpInterceptorFn } from '@angular/common/http';

export const csrfInterceptor: HttpInterceptorFn = (req, next) => {
  const csrfCookie = document.cookie.split('; ').find((cookie) => cookie.startsWith('XSRF-TOKEN='));

  if (!csrfCookie) {
    return next(req);
  }

  const csrfToken = decodeURIComponent(csrfCookie.substring('XSRF-TOKEN='.length));

  const isStateChangingRequest = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method);

  if (!isStateChangingRequest) {
    return next(req);
  }

  return next(
    req.clone({
      setHeaders: {
        'X-XSRF-TOKEN': csrfToken,
      },
    }),
  );
};
