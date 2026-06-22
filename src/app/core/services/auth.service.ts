import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { LoginRequest, LoginResponse } from '../models/auth.model';

const TOKEN_KEY = 'aem_auth_token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  /** Emits the current auth state so the UI (e.g. topbar, guards) can react. */
  private readonly isAuthenticated$$ = new BehaviorSubject<boolean>(this.hasToken());
  readonly isAuthenticated$: Observable<boolean> = this.isAuthenticated$$.asObservable();

  constructor(private http: HttpClient) {}

  /**
   * Calls POST /account/login with { username, password } and stores the
   * returned Bearer token in localStorage so it survives page refreshes.
   *
   * The spec only says "Response: Bearer Token" without pinning down the
   * exact wire format, so this tries a JSON response first (either a plain
   * JSON string or an object like { token: "..." }) and falls back to
   * reading the body as raw text if the server returns the token unquoted
   * with a non-JSON content type.
   */
  login(credentials: LoginRequest): Observable<string> {
    return this.http
      .post<LoginResponse | string>(`${environment.apiBaseUrl}/account/login`, credentials, {
        responseType: 'json'
      })
      .pipe(
        catchError(() =>
          this.http.post(`${environment.apiBaseUrl}/account/login`, credentials, {
            responseType: 'text'
          })
        ),
        map(res => this.extractToken(res)),
        tap(token => this.setToken(token))
      );
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    this.isAuthenticated$$.next(false);
  }

  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  isLoggedIn(): boolean {
    return this.hasToken();
  }

  private setToken(token: string): void {
    localStorage.setItem(TOKEN_KEY, token);
    this.isAuthenticated$$.next(true);
  }

  private hasToken(): boolean {
    return !!localStorage.getItem(TOKEN_KEY);
  }

  /** Normalizes whatever shape the API returns into a plain token string. */
  private extractToken(res: LoginResponse | string): string {
    if (typeof res === 'string') {
      return res.trim();
    }
    const token = res?.token ?? res?.access_token ?? res?.bearerToken;
    if (typeof token === 'string' && token.length > 0) {
      return token;
    }
    throw new Error('Login response did not contain a recognizable Bearer token.');
  }
}
