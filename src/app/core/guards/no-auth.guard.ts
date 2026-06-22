import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Prevents an already-authenticated user from landing back on the Sign In
 * screen (e.g. by navigating to /sign-in manually after logging in) —
 * sends them straight to the Dashboard instead.
 */
@Injectable({ providedIn: 'root' })
export class NoAuthGuard implements CanActivate {
  constructor(private authService: AuthService, private router: Router) {}

  canActivate(): boolean | UrlTree {
    if (!this.authService.isLoggedIn()) {
      return true;
    }
    return this.router.createUrlTree(['/dashboard']);
  }
}
