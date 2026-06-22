import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { AuthService } from './auth.service';
import { environment } from '../../../environments/environment';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule]
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should report logged out when no token is stored', () => {
    expect(service.isLoggedIn()).toBeFalse();
  });

  it('should store the Bearer token returned as a raw string', () => {
    service.login({ username: 'user@aemenersol.com', password: 'Test@123' }).subscribe();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/account/login`);
    expect(req.request.method).toBe('POST');
    req.flush('abc.def.ghi');

    expect(service.isLoggedIn()).toBeTrue();
    expect(service.getToken()).toBe('abc.def.ghi');
  });

  it('should extract the token when the API wraps it in a `token` field', () => {
    service.login({ username: 'user@aemenersol.com', password: 'Test@123' }).subscribe();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/account/login`);
    req.flush({ token: 'wrapped-token-value' });

    expect(service.getToken()).toBe('wrapped-token-value');
  });

  it('should clear the token on logout', () => {
    service.login({ username: 'user@aemenersol.com', password: 'Test@123' }).subscribe();
    httpMock.expectOne(`${environment.apiBaseUrl}/account/login`).flush('some-token');
    expect(service.isLoggedIn()).toBeTrue();

    service.logout();
    expect(service.isLoggedIn()).toBeFalse();
  });
});
