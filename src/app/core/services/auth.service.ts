import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject, Observable, from, of, throwError } from 'rxjs';
import { catchError, map, switchMap, tap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { LoginRequest, LoginResponse, LoginResult, OfflineLoginError } from '../models/auth.model';
import { PouchAuthService } from './pouch-auth.service';

const TOKEN_KEY = 'aem_auth_token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  /** Emits the current auth state so the UI (e.g. topbar, guards) can react. */
  private readonly isAuthenticated$$ = new BehaviorSubject<boolean>(this.hasToken());
  readonly isAuthenticated$: Observable<boolean> = this.isAuthenticated$$.asObservable();

  constructor(private http: HttpClient, private pouchAuth: PouchAuthService) {}

  /**
   * Online-first, offline-fallback login:
   *
   * 1. Always try the real API first (POST /account/login).
   * 2. If the API responds successfully, cache the credential (password
   *    hash, never plaintext) and token in PouchDB for offline reuse, then
   *    sign the user in.
   * 3. If the API actively rejects the credentials (4xx), surface that
   *    error as-is — the server is the source of truth, no fallback.
   * 4. If the API is unreachable (network error / status 0), fall back to
   *    validating the entered credentials against the local PouchDB cache
   *    from a previous successful login on this device.
   */
  login(credentials: LoginRequest): Observable<LoginResult> {
    return this.loginOnline(credentials).pipe(
      map(token => ({ token, source: 'online' as const })),
      tap(result => this.onLoginSuccess(result.token, credentials)),
      catchError((error: unknown) => {
        if (this.isNetworkError(error)) {
          return this.loginOffline(credentials);
        }
        // Server reachable and rejected the credentials — no fallback.
        return throwError(() => error);
      })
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

  /**
   * The spec only says "Response: Bearer Token" without pinning down the
   * exact wire format, so this tries a JSON response first (either a plain
   * JSON string or an object like { token: "..." }) and falls back to
   * reading the body as raw text if the server returns the token unquoted
   * with a non-JSON content type.
   */
  private loginOnline(credentials: LoginRequest): Observable<string> {
    return this.http
      .post<LoginResponse | string>(`${environment.apiBaseUrl}/account/login`, credentials, {
        responseType: 'json'
      })
      .pipe(
        catchError(err => {
          // A JSON-parse failure on a 2xx response still means the server
          // approved the login but returned plain text — retry as text.
          if (err instanceof HttpErrorResponse && err.status >= 200 && err.status < 300) {
            return this.http.post(`${environment.apiBaseUrl}/account/login`, credentials, {
              responseType: 'text'
            });
          }
          return throwError(() => err);
        }),
        map(res => this.extractToken(res))
      );
  }

  private loginOffline(credentials: LoginRequest): Observable<LoginResult> {
    return from(this.pouchAuth.verifyOffline(credentials.username, credentials.password)).pipe(
      switchMap(token => {
        if (!token) {
          return throwError(() => new OfflineLoginError());
        }
        const result: LoginResult = { token, source: 'offline' };
        this.setToken(result.token);
        return of(result);
      })
    );
  }

  private onLoginSuccess(token: string, credentials: LoginRequest): void {
    this.setToken(token);
    // Fire-and-forget: failing to cache shouldn't block a successful login.
    this.pouchAuth.cacheCredential(credentials.username, credentials.password, token).catch(err => {
      console.warn('Could not cache credentials for offline use:', err);
    });
  }

  private isNetworkError(error: unknown): boolean {
    return error instanceof HttpErrorResponse && error.status === 0;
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
