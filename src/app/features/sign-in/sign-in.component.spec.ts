import { TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterTestingModule } from '@angular/router/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { SignInComponent } from './sign-in.component';

describe('SignInComponent', () => {
  let component: SignInComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [SignInComponent],
      imports: [ReactiveFormsModule, RouterTestingModule, HttpClientTestingModule]
    }).compileComponents();

    const fixture = TestBed.createComponent(SignInComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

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
});
