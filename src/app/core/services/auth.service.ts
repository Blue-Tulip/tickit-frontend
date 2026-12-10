import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, switchMap } from 'rxjs';

import { environment } from '../../../environments/environment';
import { CsrfService } from './csrf.service';

export interface LoginRequest {
  email: string;
  password: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);

  private readonly csrfService = inject(CsrfService);

  private readonly apiUrl = environment.apiUrl;

  login(credentials: LoginRequest): Observable<void> {
    return this.csrfService.loadToken().pipe(
      switchMap(() =>
        this.http.post<void>(`${this.apiUrl}/api/auth/login`, credentials, {
          withCredentials: true,
        }),
      ),
    );
  }
}
