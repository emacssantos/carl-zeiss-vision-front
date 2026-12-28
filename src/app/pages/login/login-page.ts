import { Component, inject, signal } from '@angular/core';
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
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal('');

  protected onSubmit(): void {
    if (!this.username.trim() || !this.password) {
      this.errorMessage.set('Enter your username and password to continue.');
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');

    this.api.login(this.username.trim(), this.password).subscribe({
      next: () => {
        this.submitting.set(false);
        void this.router.navigate(['/inventory']);
      },
      error: error => {
        this.submitting.set(false);
        const status = (error as { status?: number })?.status;
        const message = (error as { message?: string })?.message;
        this.errorMessage.set(
          status === 401
            ? 'The username or password is incorrect. Please try again.'
            : message || 'Sign-in failed. Please try again.',
        );
      },
    });
  }
}
