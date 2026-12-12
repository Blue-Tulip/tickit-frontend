import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { timer } from 'rxjs';

import { User } from '../../../core/models/user.model';
import { UserService } from '../../../core/services/user.service';

@Component({
  selector: 'app-my-account',
  imports: [FormsModule],
  templateUrl: './my-account.html',
  styleUrl: './my-account.scss',
})
export class MyAccount implements OnInit {
  private readonly userService = inject(UserService);
  private readonly router = inject(Router);

  user = signal<User | null>(null);

  isLoading = signal(true);
  isSavingUsername = signal(false);
  isSavingPassword = signal(false);

  showOldPassword = false;
  showNewPassword = false;
  showConfirmPassword = false;

  successMessage = signal<string | null>(null);
  errorMessage = signal<string | null>(null);

  // Username form
  username = '';

  // Password form
  oldPassword = '';
  newPassword = '';
  confirmPassword = '';

  ngOnInit(): void {
    this.loadUser();
  }

  /**
   * Retrieves the currently authenticated user.
   */
  private loadUser(): void {
    this.userService.getCurrentUser().subscribe({
      next: (user) => {
        this.user.set(user);
        this.username = user.username;
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('Error loading user:', error);

        this.showError('Unable to retrieve your account information.');
        this.isLoading.set(false);
      },
    });
  }

  /**
   * Updates the username.
   */
  saveUsername(): void {
    const newUsername = this.username.trim();

    if (!newUsername || this.isSavingUsername()) {
      return;
    }

    // Validate username format.
    const usernamePattern = /^[a-zA-Z0-9_]{3,30}$/;

    if (!usernamePattern.test(newUsername)) {
      this.showError(
        'Username must contain between 3 and 30 characters and only letters, digits or underscores.',
      );
      return;
    }

    this.isSavingUsername.set(true);
    this.clearMessages();

    this.userService.updateUsername(newUsername).subscribe({
      next: (updatedUser) => {
        this.user.set(updatedUser);
        this.username = updatedUser.username;

        this.isSavingUsername.set(false);

        this.showSuccess('Username updated successfully!');
      },
      error: (error) => {
        console.error('Error updating username:', error);

        this.showError('Unable to update your username. It may already be in use.');

        this.isSavingUsername.set(false);
      },
    });
  }

  /**
   * Updates the password.
   */
  savePassword(): void {
    if (this.isSavingPassword()) {
      return;
    }

    this.clearMessages();

    // Check that all password fields are filled.
    if (!this.oldPassword || !this.newPassword || !this.confirmPassword) {
      this.showError('Please fill in all password fields.');
      return;
    }

    // Check password confirmation.
    if (this.newPassword !== this.confirmPassword) {
      this.showError('New passwords do not match.');
      return;
    }

    // Validate password length and complexity.
    const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z0-9\s]).{15,128}$/;

    if (!passwordPattern.test(this.newPassword)) {
      this.showError(
        'Password must contain 15 to 128 characters, including an uppercase letter, a lowercase letter, a digit and a special character.',
      );
      return;
    }

    // BCrypt supports a maximum of 72 UTF-8 bytes.
    if (new TextEncoder().encode(this.newPassword).length > 72) {
      this.showError('Password must not exceed 72 bytes when encoded in UTF-8.');
      return;
    }

    this.isSavingPassword.set(true);

    this.userService.updatePassword(this.oldPassword, this.newPassword).subscribe({
      next: () => {
        this.oldPassword = '';
        this.newPassword = '';
        this.confirmPassword = '';

        this.isSavingPassword.set(false);

        this.showSuccess('Password updated successfully!');
      },
      error: (error) => {
        console.error('Error updating password:', error);

        this.showError(
          'Unable to update your password. Please check your current password and try again.',
        );

        this.isSavingPassword.set(false);
      },
    });
  }

  /**
   * Displays a temporary success notification.
   */
  private showSuccess(message: string): void {
    this.errorMessage.set(null);
    this.successMessage.set(message);

    timer(4000).subscribe(() => {
      this.successMessage.set(null);
    });
  }

  /**
   * Displays a temporary error notification.
   */
  private showError(message: string): void {
    this.successMessage.set(null);
    this.errorMessage.set(message);

    timer(5000).subscribe(() => {
      this.errorMessage.set(null);
    });
  }

  /**
   * Clears feedback messages.
   */
  private clearMessages(): void {
    this.successMessage.set(null);
    this.errorMessage.set(null);
  }

  /**
   * Returns to the dashboard.
   */
  cancel(): void {
    this.router.navigate(['/dashboard']);
  }

  toggleOldPasswordVisibility(): void {
    this.showOldPassword = !this.showOldPassword;
  }

  toggleNewPasswordVisibility(): void {
    this.showNewPassword = !this.showNewPassword;
  }

  toggleConfirmPasswordVisibility(): void {
    this.showConfirmPassword = !this.showConfirmPassword;
  }
}
