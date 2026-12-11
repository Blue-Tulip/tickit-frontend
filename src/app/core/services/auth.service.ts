import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, switchMap, tap, catchError, of, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { CsrfService } from './csrf.service';
import { UserService } from './user.service';
import { User } from '../models/user.model';
import { TaskService } from './task.service';

export interface LoginRequest {
  email: string;
  password: string;
}
export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly csrfService = inject(CsrfService);
  private readonly userService = inject(UserService);

  private readonly taskService = inject(TaskService);
  private readonly apiUrl = environment.apiUrl;

  // Utilisateur actuellement connecté
  currentUser = signal<User | null>(null);

  // État de connexion réactif
  isAuthenticated = computed(() => this.currentUser() !== null);

  login(credentials: LoginRequest): Observable<void> {
    // Clear tasks cached from a previous user.
    this.taskService.clearTasksCache();

    return this.csrfService.loadToken().pipe(
      switchMap(() =>
        this.http.post<void>(`${this.apiUrl}/api/auth/login`, credentials, {
          withCredentials: true,
        }),
      ),
      switchMap(() => this.userService.getCurrentUser()),
      tap((user) => this.currentUser.set(user)),
      map(() => undefined),
    );
  }

  logout(): Observable<void> {
    // Clear cached tasks when logging out.
    this.taskService.clearTasksCache();

    return this.csrfService.loadToken().pipe(
      switchMap(() =>
        this.http.post<void>(`${this.apiUrl}/api/auth/logout`, {}, { withCredentials: true }),
      ),
      tap(() => this.currentUser.set(null)),
    );
  }

  // Vérifie la session lorsqu'on recharge l'application
  refreshSession(): Observable<User | null> {
    return this.userService.getCurrentUser().pipe(
      tap((user) => this.currentUser.set(user)),
      catchError((error) => {
        if (error.status === 401 || error.status === 403) {
          this.currentUser.set(null);
          return of(null);
        }

        // On conserve l'état actuel en cas d'erreur réseau
        // ou d'erreur serveur.
        throw error;
      }),
    );
  }

  register(credentials: RegisterRequest): Observable<User> {
    return this.csrfService
      .loadToken()
      .pipe(
        switchMap(() =>
          this.http.post<User>(`${this.apiUrl}/api/users`, credentials, { withCredentials: true }),
        ),
      );
  }
}
