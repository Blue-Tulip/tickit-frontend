import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { User } from '../models/user.model';

export interface UpdateUsernameRequest {
  username: string;
}

export interface UpdatePasswordRequest {
  oldPassword: string;
  newPassword: string;
}

@Injectable({
  providedIn: 'root',
})
export class UserService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = environment.apiUrl;

  /**
   * Retrieves the currently authenticated user.
   */
  getCurrentUser(): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/api/users/me`, {
      withCredentials: true,
    });
  }

  /**
   * Updates the authenticated user's username.
   */
  updateUsername(username: string): Observable<User> {
    const request: UpdateUsernameRequest = { username };

    return this.http.put<User>(`${this.apiUrl}/api/users/me/username`, request, {
      withCredentials: true,
    });
  }

  /**
   * Updates the authenticated user's password.
   */
  updatePassword(oldPassword: string, newPassword: string): Observable<void> {
    const request: UpdatePasswordRequest = {
      oldPassword,
      newPassword,
    };

    return this.http.put<void>(`${this.apiUrl}/api/users/me/password`, request, {
      withCredentials: true,
    });
  }
}
