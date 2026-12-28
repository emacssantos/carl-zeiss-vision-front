import { Injectable, signal } from '@angular/core';

export interface LoginResult {
  accessToken: string;
  expiresAtUtc: Date;
  userId: number;
  userName: string;
  role: string;
}

/**
 * Holds the signed-in session. The JWT is mirrored in memory (signal) and
 * localStorage under `carl-zeiss-vision.token` so it survives page reloads.
 * Guards, the auth interceptor, and the login page read/write this service.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly tokenKey = 'carl-zeiss-vision.token';
  private readonly token = signal<string | null>(null);
  readonly isAuthenticated = this.token.asReadonly();

  /** Persist an access token (received from POST /api/auth/login) and mark the user as authenticated. */
  saveToken(token: string): void {
    localStorage.setItem(this.tokenKey, token);
    this.token.set(token);
  }

  /** Read the current access token from memory/localStorage. */
  getToken(): string | null {
    let current = this.token();
    if (!current) {
      current = localStorage.getItem(this.tokenKey);
      if (current) {
        this.token.set(current);
      }
    }
    return current;
  }

  /** Clear the stored token — call this on logout or on unauthorized responses. */
  clearToken(): void {
    localStorage.removeItem(this.tokenKey);
    this.token.set(null);
  }

  /** True when a token is stored. */
  isLoggedIn(): boolean {
    return !!this.getToken();
  }
}