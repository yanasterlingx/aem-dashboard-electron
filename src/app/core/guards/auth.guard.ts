import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Blocks navigation into protected routes (the Dashboard module) unless a
 * valid token is present. Anyone trying to bypass Sign In by typing the
 * URL directly is redirected straight back to /sign-in.
 */
@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate {
  constructor(private authService: AuthService, private router: Router) {}

  canActivate(): boolean | UrlTree {
    if (this.authService.isLoggedIn()) {
      return true;
    }
    return this.router.createUrlTree(['/sign-in']);
  }
}
