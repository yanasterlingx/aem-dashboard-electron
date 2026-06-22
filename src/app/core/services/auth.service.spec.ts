import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { AuthService } from './auth.service';
import { PouchAuthService } from './pouch-auth.service';
import { environment } from '../../../environments/environment';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;
  let pouchAuth: PouchAuthService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule]
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
    pouchAuth = TestBed.inject(PouchAuthService);
    // AuthService fire-and-forgets a real PouchDB write on every successful
    // login (see onLoginSuccess) — mock it out so these tests don't depend
    // on IndexedDB actually being available/writable in the test runner.
    spyOn(pouchAuth, 'cacheCredential').and.resolveTo();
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

  it('should not fall back to PouchDB when the server actively rejects the credentials', () => {
    spyOn(pouchAuth, 'verifyOffline');
    let caughtError: unknown;

    service.login({ username: 'user@aemenersol.com', password: 'WrongPassword' }).subscribe({
      error: err => (caughtError = err)
    });

    httpMock
      .expectOne(`${environment.apiBaseUrl}/account/login`)
      .flush('Invalid credentials', { status: 401, statusText: 'Unauthorized' });

    expect(pouchAuth.verifyOffline).not.toHaveBeenCalled();
    expect(service.isLoggedIn()).toBeFalse();
    expect(caughtError).toBeTruthy();
  });

  it('should fall back to PouchDB and sign in when the API is unreachable and the cache matches', async () => {
    spyOn(pouchAuth, 'verifyOffline').and.resolveTo('cached-token');
    let result: { token: string; source: string } | undefined;

    service.login({ username: 'user@aemenersol.com', password: 'Test@123' }).subscribe({
      next: r => (result = r)
    });

    httpMock
      .expectOne(`${environment.apiBaseUrl}/account/login`)
      .error(new ProgressEvent('error'), { status: 0, statusText: 'Unknown Error' });

    await Promise.resolve();
    await Promise.resolve();

    expect(result).toEqual({ token: 'cached-token', source: 'offline' });
    expect(service.isLoggedIn()).toBeTrue();
    expect(service.getToken()).toBe('cached-token');
  });

  it('should reject login when the API is unreachable and no cached credential matches', async () => {
    spyOn(pouchAuth, 'verifyOffline').and.resolveTo(null);
    let caughtError: unknown;

    service.login({ username: 'nobody@aemenersol.com', password: 'WrongPass1' }).subscribe({
      error: err => (caughtError = err)
    });

    httpMock
      .expectOne(`${environment.apiBaseUrl}/account/login`)
      .error(new ProgressEvent('error'), { status: 0, statusText: 'Unknown Error' });

    await Promise.resolve();
    await Promise.resolve();

    expect(caughtError).toBeInstanceOf(Error);
    expect(service.isLoggedIn()).toBeFalse();
  });
});
