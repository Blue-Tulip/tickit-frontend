import { Component, OnInit, inject, computed } from '@angular/core';
import { RouterLink, Router } from '@angular/router';

import { AuthService } from '../../core/services/auth.service';

@Component({
  imports: [RouterLink],
  selector: 'app-navbar',
  templateUrl: './navbar.html',
})
export class Navbar implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  isMenuOpen = false;

  isAuthenticated = this.authService.isAuthenticated;

  userInitial = computed(() => {
    const username = this.authService.currentUser()?.username;

    return username?.trim().charAt(0).toUpperCase() || '';
  });

  ngOnInit(): void {
    this.authService.refreshSession().subscribe({
      error: (error) => {
        console.error('Unable to refresh session:', error);
      },
    });
  }

  toggleMenu(): void {
    this.isMenuOpen = !this.isMenuOpen;
  }

  logout(): void {
    this.authService.logout().subscribe({
      next: () => {
        this.isMenuOpen = false;
        this.router.navigate(['/']);
      },
      error: (error) => {
        console.error('Logout failed:', error);
      },
    });
  }
}
