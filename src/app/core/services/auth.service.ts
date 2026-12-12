import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import {
  Observable,
  switchMap,
  tap,
  catchError,
  of,
  map,
  throwError,
  finalize,
  shareReplay,
} from 'rxjs';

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

  private readonly sessionInitialized = signal(false);

  // Observable partagé pour éviter plusieurs appels simultanés au backend.
  private sessionCheck$: Observable<User | null> | null = null;

  readonly isSessionInitialized = computed(() => this.sessionInitialized());

  // Current logged in user
  currentUser = signal<User | null>(null);

  // Reactive login state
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
      tap((user) => {
        this.currentUser.set(user);
        this.sessionInitialized.set(true);
      }),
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
      tap(() => {
        this.currentUser.set(null);
        this.sessionInitialized.set(true);
      }),
    );
  }

  // Vérifie la session lorsqu'on recharge l'application

  refreshSession(): Observable<User | null> {
    return this.ensureSession();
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
  ensureSession(): Observable<User | null> {
    // La session a déjà été vérifiée.
    if (this.sessionInitialized()) {
      return of(this.currentUser());
    }

    // Une vérification est déjà en cours.
    if (this.sessionCheck$) {
      return this.sessionCheck$;
    }

    this.sessionCheck$ = this.userService.getCurrentUser().pipe(
      tap((user) => {
        this.currentUser.set(user);
        this.sessionInitialized.set(true);
      }),

      catchError((error) => {
        if (error.status === 401 || error.status === 403) {
          this.currentUser.set(null);
          this.sessionInitialized.set(true);

          return of(null);
        }

        // Une erreur réseau ne signifie pas que la session est invalide.
        return throwError(() => error);
      }),

      finalize(() => {
        this.sessionCheck$ = null;
      }),

      shareReplay(1),
    );

    return this.sessionCheck$;
  }

  checkSessionAgain(): Observable<User | null> {
    // If a session check is already running, reuse it.
    if (this.sessionCheck$) {
      return this.sessionCheck$;
    }

    // Force a new session verification with the backend.
    this.sessionInitialized.set(false);

    return this.ensureSession();
  }
}
