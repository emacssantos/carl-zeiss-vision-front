import { inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

/**
 * Attaches the stored JWT access token as an Authorization: Bearer header to
 * every outgoing API request, and clears the session + redirects to login on
 * 401 Unauthorized responses.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const token = auth.getToken();
  const headers = token ? req.headers.set('Authorization', `Bearer ${token}`) : req.headers;
  return next(req.clone({ headers })).pipe(
    catchError(err => {
      if ((err as { status?: number })?.status === 401) {
        auth.clearToken();
        void router.navigate(['/login']);
      }
      return throwError(() => err);
    }),
  );
};
