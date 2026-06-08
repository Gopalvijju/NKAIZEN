import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { OnboardingService } from '../../../core/services/onboarding.service';

@Component({
  selector: 'app-step1-account',
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div style="font-size:16px;font-weight:700;color:#111;margin-bottom:4px">Create your admin account</div>
    <div style="font-size:13px;color:#6b7280;margin-bottom:20px">You'll use this to manage your company on NKAIZEN</div>

    <form [formGroup]="form" (ngSubmit)="submit()">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:14px">
        <div>
          <label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Full Name *</label>
          <input formControlName="name" placeholder="Your name" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px">
        </div>
        <div>
          <label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Work Email *</label>
          <input formControlName="email" type="email" placeholder="you@company.com" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px">
        </div>
        <div>
          <label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Mobile Number *</label>
          <input formControlName="mobile" placeholder="+91 98765 43210" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px">
        </div>
        <div>
          <label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Password *</label>
          <input formControlName="password" type="password" placeholder="Min. 8 characters" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px">
        </div>
      </div>
      <div style="margin-bottom:16px">
        <label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Company Name *</label>
        <input formControlName="companyName" placeholder="SecureGuard Pvt Ltd" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px">
      </div>

      <div *ngIf="otpSent" style="margin-bottom:16px">
        <label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Enter OTP *</label>
        <input formControlName="otp" placeholder="6-digit code from your email" style="width:100%;box-sizing:border-box;border:1px solid #1e5fa8;border-radius:6px;padding:8px 10px;font-size:13px">
        <div style="font-size:11px;color:#6b7280;margin-top:4px">Check your email for the verification code</div>
      </div>

      <div *ngIf="error" style="color:#dc2626;font-size:12px;margin-bottom:12px">{{error}}</div>

      <div style="display:flex;justify-content:flex-end">
        <button type="submit" [disabled]="loading" style="background:#1e5fa8;color:#fff;border:none;padding:10px 28px;border-radius:6px;font-weight:600;font-size:13px;cursor:pointer">
          {{ loading ? 'Please wait...' : otpSent ? 'Verify & Continue →' : 'Send OTP →' }}
        </button>
      </div>
    </form>
  `
})
export class Step1AccountComponent {
  form: FormGroup;
  otpSent = false;
  loading = false;
  error = '';

  constructor(private fb: FormBuilder, private svc: OnboardingService, private router: Router) {
    this.form = this.fb.group({
      name: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      mobile: ['', Validators.required],
      password: ['', [Validators.required, Validators.minLength(8)]],
      companyName: ['', Validators.required],
      otp: ['']
    });
  }

  submit() {
    if (this.form.invalid) return;
    this.loading = true;
    this.error = '';

    if (!this.otpSent) {
      const { name, email, password, mobile, companyName } = this.form.value;
      this.svc.register({ name, email, password, mobile, companyName }).subscribe({
        next: () => { this.otpSent = true; this.loading = false; },
        error: (e: any) => { this.error = e.error?.error || 'Registration failed'; this.loading = false; }
      });
    } else {
      const { email, otp } = this.form.value;
      this.svc.verifyEmail(email, otp).subscribe({
        next: (res: any) => {
          localStorage.setItem('token', res.token);
          this.router.navigate(['/register/company']);
        },
        error: (e: any) => { this.error = e.error?.error || 'Invalid OTP'; this.loading = false; }
      });
    }
  }
}
