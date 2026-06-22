import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs/operators';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-sign-in',
  templateUrl: './sign-in.component.html',
  styleUrls: ['./sign-in.component.scss']
})
export class SignInComponent implements OnInit {
  form!: FormGroup;
  isSubmitting = false;
  serverError: string | null = null;
  sessionExpired = false;
  showPassword = false;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });

    this.sessionExpired = this.route.snapshot.queryParamMap.get('sessionExpired') === 'true';
  }

  get email() {
    return this.form.get('email');
  }

  get password() {
    return this.form.get('password');
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  /** Quick-fill of the QA credential, purely a UX convenience for the test build. */
  fillTestCredentials(): void {
    this.form.setValue({ email: 'user@aemenersol.com', password: 'Test@123' });
  }

  onSubmit(): void {
    this.serverError = null;

    // Prevent submission if the form is incomplete or invalid.
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    const { email, password } = this.form.value;

    this.authService
      .login({ username: email, password })
      .pipe(finalize(() => (this.isSubmitting = false)))
      .subscribe({
        next: () => this.router.navigate(['/dashboard']),
        error: (err: HttpErrorResponse) => this.handleLoginError(err)
      });
  }

  private handleLoginError(err: HttpErrorResponse): void {
    if (err.status === 401 || err.status === 400) {
      this.serverError = 'Incorrect email or password. Please try again.';
    } else if (err.status === 0) {
      this.serverError = 'Could not reach the server. Check your connection and try again.';
    } else {
      this.serverError = 'Something went wrong while signing in. Please try again.';
    }
  }
}
