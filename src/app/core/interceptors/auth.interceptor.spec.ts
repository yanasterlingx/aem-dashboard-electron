import { TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController
} from '@angular/common/http/testing';
import { HttpClient, HTTP_INTERCEPTORS } from '@angular/common/http';
import { RouterTestingModule } from '@angular/router/testing';
import { Router } from '@angular/router';
import { AuthInterceptor } from './auth.interceptor';
import { AuthService } from '../services/auth.service';

describe('AuthInterceptor', () => {
  let httpClient: HttpClient;
  let httpMock: HttpTestingController;
  let authService: AuthService;
  let router: Router;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule, RouterTestingModule],
      providers: [{ provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true }]
    });

    httpClient = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should attach the Authorization header when a token is present', () => {
    localStorage.setItem('aem_auth_token', 'my-token');

    httpClient.get('/api/dashboard').subscribe();

    const req = httpMock.expectOne('/api/dashboard');
    expect(req.request.headers.get('Authorization')).toBe('Bearer my-token');
    req.flush({});
  });

  it('should not attach an Authorization header when no token is present', () => {
    httpClient.get('/api/dashboard').subscribe();

    const req = httpMock.expectOne('/api/dashboard');
    expect(req.request.headers.has('Authorization')).toBeFalse();
    req.flush({});
  });

  it('should log out and redirect to /sign-in on a 401 response', () => {
    localStorage.setItem('aem_auth_token', 'expired-token');
    const navigateSpy = spyOn(router, 'navigate');

    httpClient.get('/api/dashboard').subscribe({ error: () => undefined });

    const req = httpMock.expectOne('/api/dashboard');
    req.flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });

    expect(authService.isLoggedIn()).toBeFalse();
    expect(navigateSpy).toHaveBeenCalledWith(['/sign-in'], {
      queryParams: { sessionExpired: true }
    });
  });
});
