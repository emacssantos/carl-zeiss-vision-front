import { Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../../core/api/api.service';
import { AppButtonComponent } from '../../common/button/button';
import { AppInputComponent } from '../../common/input/input';

/**
 * ZEISS Vision sign-in page. Authenticates against POST /api/auth/login
 * and navigates to the inventory on success.
 */
@Component({
  selector: 'app-login-page',
  imports: [FormsModule, AppInputComponent, AppButtonComponent],
  templateUrl: './login-page.html',
  styleUrls: ['./login-page.scss'],
})
export class LoginPage {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  protected username = '';
  protected password = '';
  protected readonly validationError = signal('');

  protected readonly submitting = computed(() => this.api.loginLoading());
  protected readonly errorMessage = computed(() => {
    if (this.validationError()) return this.validationError()!;
    const err = this.api.loginError();
    if (!err) return '';
    return err.status === 401
      ? 'The username or password is incorrect. Please try again.'
      : err.message || 'Sign-in failed. Please try again.';
  });

  constructor() {
    effect(() => {
      if (this.api.loginData()) {
        void this.router.navigate(['/inventory']);
      }
    });
  }

  protected onSubmit(): void {
    if (!this.username.trim() || !this.password) {
      this.validationError.set('Enter your username and password to continue.');
      return;
    }
    this.validationError.set('');
    this.api.login(this.username.trim(), this.password);
  }
}
