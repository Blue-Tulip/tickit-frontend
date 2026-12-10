import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class CsrfService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = environment.apiUrl;

  loadToken(): Observable<void> {
    return this.http.get<void>(`${this.apiUrl}/api/auth/csrf`, {
      withCredentials: true,
    });
  }
}
