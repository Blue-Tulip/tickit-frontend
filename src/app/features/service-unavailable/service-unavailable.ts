import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { timer } from 'rxjs';

import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-service-unavailable',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './service-unavailable.html',
  styleUrl: './service-unavailable.scss',
})
export class ServiceUnavailable {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);

  isRetrying = signal(false);
  toastMessage = signal<string | null>(null);
  toastType = signal<'success' | 'error' | 'loading'>('loading');

  retry(): void {
    if (this.isRetrying()) {
      return;
    }

    this.isRetrying.set(true);
    this.showToast('Checking server availability...', 'loading');

    this.authService.checkSessionAgain().subscribe({
      next: (user) => {
        if (user) {
          this.showToast('Connection restored!', 'success');

          const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');

          const safeUrl =
            returnUrl?.startsWith('/') && !returnUrl.startsWith('//') ? returnUrl : '/dashboard';

          timer(700).subscribe(() => {
            this.router.navigateByUrl(safeUrl);
          });
        } else {
          this.isRetrying.set(false);
          this.showToast('Session expired. Please sign in again.', 'error');

          timer(3000).subscribe(() => {
            this.router.navigate(['/login']);
          });
        }
      },

      error: (error) => {
        console.error('Server retry failed:', error);

        this.isRetrying.set(false);
        this.showToast('Server is still unavailable. Please try again later.', 'error');

        timer(4000).subscribe(() => {
          this.toastMessage.set(null);
        });
      },
    });
  }

  private showToast(message: string, type: 'success' | 'error' | 'loading'): void {
    this.toastMessage.set(message);
    this.toastType.set(type);
  }
}
