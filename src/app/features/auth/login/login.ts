import { Component, inject, signal, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { timer } from 'rxjs';

import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {
  private readonly fb = inject(FormBuilder);

  private readonly authService = inject(AuthService);

  private readonly router = inject(Router);

  protected readonly isLoading = signal(false);

  protected readonly isPasswordVisible = signal(false);

  protected readonly errorMessage = signal<string | null>(null);

  successMessage = signal<string | null>(null);

  private readonly route = inject(ActivatedRoute);

  protected readonly loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  protected togglePasswordVisibility(): void {
    this.isPasswordVisible.update((visible) => !visible);
  }
  ngOnInit(): void {
    if (this.route.snapshot.queryParamMap.get('registered') === 'true') {
      this.successMessage.set('Your account has been created successfully!');

      // Remove the query parameter to avoid showing the toast again.
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { registered: null },
        replaceUrl: true,
      });

      timer(4000).subscribe(() => {
        this.successMessage.set(null);
      });
    }
  }

  protected onSubmit(): void {
    if (this.loginForm.invalid || this.isLoading()) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.errorMessage.set(null);
    this.isLoading.set(true);

    this.authService.login(this.loginForm.getRawValue()).subscribe({
      next: () => {
        this.isLoading.set(false);

        // The browser now handles the authentication cookie.
        // No JWT needs to be stored by Angular.

        this.router.navigate(['/dashboard']);
      },

      error: (error) => {
        this.isLoading.set(false);

        if (error.status === 401) {
          this.errorMessage.set('Email ou mot de passe incorrect.');
        } else if (error.status === 403) {
          this.errorMessage.set('Votre session a expiré ou votre requête a été refusée.');
        } else if (error.status === 0) {
          this.errorMessage.set('Impossible de contacter le serveur. Vérifie ta connexion.');
        } else {
          this.errorMessage.set('Une erreur est survenue. Veuillez réessayer.');
        }
      },
    });
  }
}
