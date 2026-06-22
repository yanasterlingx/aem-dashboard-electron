import { TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { SignInComponent } from './sign-in.component';
import { environment } from '../../../environments/environment';
import { PouchAuthService } from '../../core/services/pouch-auth.service';

describe('SignInComponent', () => {
  let component: SignInComponent;
  let httpMock: HttpTestingController;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [SignInComponent],
      imports: [ReactiveFormsModule, RouterTestingModule, HttpClientTestingModule]
    }).compileComponents();

    const fixture = TestBed.createComponent(SignInComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  afterEach(() => httpMock.verify());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should start with an invalid, empty form', () => {
    expect(component.form.invalid).toBeTrue();
  });

  it('should mark the form invalid for a malformed email', () => {
    component.form.setValue({ email: 'not-an-email', password: 'Test@123' });
    expect(component.email?.invalid).toBeTrue();
  });

  it('should mark the form valid for correct credentials', () => {
    component.form.setValue({ email: 'user@aemenersol.com', password: 'Test@123' });
    expect(component.form.valid).toBeTrue();
  });

  it('should not call onSubmit login logic when the form is invalid', () => {
    component.form.setValue({ email: '', password: '' });
    component.onSubmit();
    expect(component.form.touched).toBeTrue();
  });

  it('should navigate to /dashboard without the offline flag on a normal online login', () => {
    const pouchAuth = TestBed.inject(PouchAuthService);
    spyOn(pouchAuth, 'cacheCredential').and.resolveTo();
    const navigateSpy = spyOn(router, 'navigate');
    component.form.setValue({ email: 'user@aemenersol.com', password: 'Test@123' });
    component.onSubmit();

    httpMock.expectOne(`${environment.apiBaseUrl}/account/login`).flush('a-valid-token');

    expect(navigateSpy).toHaveBeenCalledWith(['/dashboard'], { queryParams: {} });
  });

  it('should fall back to the PouchDB cache and flag offline mode when the API is unreachable', async () => {
    const pouchAuth = TestBed.inject(PouchAuthService);
    spyOn(pouchAuth, 'verifyOffline').and.resolveTo('cached-token');
    const navigateSpy = spyOn(router, 'navigate');

    component.form.setValue({ email: 'user@aemenersol.com', password: 'Test@123' });
    component.onSubmit();

    httpMock
      .expectOne(`${environment.apiBaseUrl}/account/login`)
      .error(new ProgressEvent('error'), { status: 0, statusText: 'Unknown Error' });

    // Offline verification is async (PouchDB); flush microtasks.
    await Promise.resolve();
    await Promise.resolve();

    expect(navigateSpy).toHaveBeenCalledWith(['/dashboard'], { queryParams: { offline: true } });
  });

  it('should show a clear message when offline and no cached credential matches', async () => {
    const pouchAuth = TestBed.inject(PouchAuthService);
    spyOn(pouchAuth, 'verifyOffline').and.resolveTo(null);

    component.form.setValue({ email: 'nobody@aemenersol.com', password: 'WrongPass1' });
    component.onSubmit();

    httpMock
      .expectOne(`${environment.apiBaseUrl}/account/login`)
      .error(new ProgressEvent('error'), { status: 0, statusText: 'Unknown Error' });

    await Promise.resolve();
    await Promise.resolve();

    expect(component.serverError).toContain('offline');
  });
});
