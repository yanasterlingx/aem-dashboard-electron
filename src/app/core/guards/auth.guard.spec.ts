import { TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { AuthGuard } from './auth.guard';

describe('AuthGuard', () => {
  let guard: AuthGuard;
  let router: Router;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [RouterTestingModule, HttpClientTestingModule]
    });
    guard = TestBed.inject(AuthGuard);
    router = TestBed.inject(Router);
  });

  afterEach(() => localStorage.clear());

  it('should allow access when a token is present', () => {
    localStorage.setItem('aem_auth_token', 'some-token');
    expect(guard.canActivate()).toBeTrue();
  });

  it('should redirect to /sign-in when no token is present', () => {
    const result = guard.canActivate();
    expect(result).not.toBeTrue();
    expect(router.serializeUrl(result as any)).toBe('/sign-in');
  });
});
