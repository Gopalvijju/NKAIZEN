import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '@core/services/auth.service';
import { SharedModule } from '@shared/shared.module';

@Component({
  selector: 'nk-login',
  standalone: true,
  imports: [SharedModule],
  template: `
    <!-- eslint-disable @angular-eslint/template/label-has-associated-control, @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <div class="login-page">
      <div class="login-card">
        <div class="login-brand">
          <div class="brand-logo">NK</div>
          <h1>NKAIZEN</h1>
          <p>Unified IT + Non-IT Platform</p>
        </div>

        <form [formGroup]="loginForm" (ngSubmit)="onSubmit()">
          <div class="form-group">            <label>Username / Email</label>
            <input type="text" formControlName="identifier" placeholder="admin or admin@nkaizen.com" [class.error]="submitted && f['identifier'].errors">
          </div>
          <div class="form-group">            <label>Password</label>
            <input type="password" formControlName="password" placeholder="Enter password" [class.error]="submitted && f['password'].errors">
          </div>
          <div class="form-group">            <label>Organization</label>
            <select formControlName="orgId">
              <option value="ORG-001">NKAIZEN Services (Default)</option>
              <option value="ORG-002">Demo Organization</option>
            </select>
          </div>

          <div class="error-msg" *ngIf="errorMessage">{{errorMessage}}</div>

          <button type="submit" class="login-btn" [disabled]="loading">
            {{loading ? 'Signing in...' : 'Sign In'}}
          </button>
          
          <button type="button" class="demo-btn" (click)="quickLogin()" [disabled]="loading">
             Quick Demo Login (Master Admin)
          </button>

          <div class="sso-divider">
            <span>or continue with</span>
          </div>

          <button type="button" class="sso-btn" (click)="ssoLogin()" [disabled]="loading">
            <svg width="18" height="18" viewBox="0 0 21 21" fill="none" xmlns="http://www.w3.org/2000/svg" style="margin-right:8px;vertical-align:middle">
              <rect x="0" y="0" width="10" height="10" fill="#F35325"/>
              <rect x="11" y="0" width="10" height="10" fill="#81BC06"/>
              <rect x="0" y="11" width="10" height="10" fill="#05A6F0"/>
              <rect x="11" y="11" width="10" height="10" fill="#FFBA08"/>
            </svg>
            Sign in with Microsoft
          </button>

          <div class="credentials-hint">
            <strong>Admin:</strong> admin / Admin&#64;123<br>
            <strong>HR Mgr:</strong> hr_mgr / HR&#64;123<br>
            <strong>Sales:</strong> sales_mgr / Sales&#64;123<br>
            <strong>Employee:</strong> employee / User&#64;123
          </div>
        </form>

        <div class="login-footer">
          <p>Sectors: IT · Security · Facility · Transport</p>
          <p class="version">v2.0 — One Platform. Every Sector. Zero Gaps.</p>
        </div>
      </div>

      <div class="login-info">
        <h2>Manage Everything From One Platform</h2>
        <ul>
          <li>CRM — Leads, Deals, Contracts, 360° Client View</li>
          <li>Payroll — PF/ESI/PT/TDS, AI Anomaly Detection</li>
          <li>Operations — Sites, Attendance, Deployment, SLA</li>
          <li>Finance — GST Invoicing, Collections, P&L</li>
          <li>Compliance — Auto Calendar, CLRA, Filing Alerts</li>
          <li>AI Assistant — Cross-module intelligence</li>
        </ul>
      </div>
    </div>
  `,
  styles: [`
    .login-page { display: flex; min-height: 100vh; }
    .login-card { width: 420px; padding: 40px; display: flex; flex-direction: column; justify-content: center; background: #fff; }
    .login-brand { text-align: center; margin-bottom: 32px; }
    .brand-logo { width: 56px; height: 56px; border-radius: 14px; background: linear-gradient(135deg, #2D2580, #0F6E56); display: flex; align-items: center; justify-content: center; color: #fff; font-size: 18px; font-weight: 700; margin: 0 auto 12px; }
    .login-brand h1 { font-size: 24px; font-weight: 700; color: #2D2580; margin: 0; }
    .login-brand p { font-size: 13px; color: #8a90a8; }
    .form-group { margin-bottom: 16px; }
    .form-group label { display: block; font-size: 12px; font-weight: 500; color: #4a4f6a; margin-bottom: 5px; }
    .form-group input, .form-group select { width: 100%; padding: 10px 14px; border: 1px solid #e2e6f0; border-radius: 8px; font-size: 14px; outline: none; }
    .form-group input:focus, .form-group select:focus { border-color: #534AB7; }
    .form-group input.error { border-color: #e05252; }
    .error-msg { color: #c0392b; font-size: 12px; margin-bottom: 12px; }
    .login-btn { width: 100%; padding: 12px; background: linear-gradient(135deg, #2D2580, #0F6E56); color: #fff; border: none; border-radius: 8px; font-size: 14px; font-weight: 600; cursor: pointer; }
    .demo-btn { width: 100%; padding: 10px; margin-top: 10px; background: #f0f2f8; color: #534AB7; border: 1px solid #e2e6f0; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer; }
    .demo-btn:hover { background: #e2e6f0; }
    .sso-divider { display: flex; align-items: center; margin: 16px 0 12px; gap: 10px; }
    .sso-divider span { font-size: 11px; color: #adb5c7; white-space: nowrap; }
    .sso-divider::before, .sso-divider::after { content: ''; flex: 1; height: 1px; background: #e2e6f0; }
    .sso-btn { width: 100%; padding: 11px; background: #fff; color: #1a1a2e; border: 1.5px solid #e2e6f0; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: 0.2s; }
    .sso-btn:hover { background: #f5f7ff; border-color: #2D2580; color: #2D2580; }
    .sso-btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .credentials-hint { margin-top: 16px; font-size: 11px; color: #8a90a8; text-align: center; }
    .credentials-hint strong { color: #534AB7; }
    .login-btn:hover { opacity: 0.9; }
    .login-btn:disabled { opacity: 0.5; }
    .login-footer { margin-top: 24px; text-align: center; font-size: 11px; color: #8a90a8; }
    .login-footer .version { margin-top: 4px; font-style: italic; }
    .login-info { flex: 1; background: linear-gradient(135deg, #2D2580, #534AB7 50%, #0F6E56); padding: 60px; display: flex; flex-direction: column; justify-content: center; color: #fff; }
    .login-info h2 { font-size: 28px; font-weight: 700; margin-bottom: 24px; }
    .login-info ul { list-style: none; padding: 0; }
    .login-info li { padding: 8px 0; font-size: 15px; opacity: 0.9; border-bottom: 1px solid rgba(255,255,255,0.15); }
    @media (max-width: 768px) { .login-page { flex-direction: column; } .login-info { display: none; } .login-card { width: 100%; } }
  `]
})
export class LoginComponent {
  loginForm: FormGroup;
  loading = false;
  submitted = false;
  errorMessage = '';

  constructor(private fb: FormBuilder, private authService: AuthService, private router: Router) {
    this.loginForm = this.fb.group({
      identifier: ['', [Validators.required]],
      password: ['', Validators.required],
      orgId: ['ORG-001']
    });
  }

  get f() { return this.loginForm.controls; }

  quickLogin(): void {
    this.loginForm.patchValue({
      identifier: 'master_admin',
      password: 'Google123',
      orgId: 'ORG-001'
    });
    this.onSubmit();
  }

  onSubmit(): void {
    this.submitted = true;
    if (this.loginForm.invalid) return;

    this.loading = true;
    this.errorMessage = '';
    const { identifier, password, orgId } = this.loginForm.value;

    this.authService.login(identifier, password, orgId).subscribe({
      next: () => { this.loading = false; this.router.navigate(['/welcome']); },
      error: (err) => { this.loading = false; this.errorMessage = err.error?.error || 'Login failed'; }
    });
  }

  ssoLogin(): void {
    const orgId = this.loginForm.value.orgId || 'ORG-001';
    // Use same-origin path so the Angular dev proxy (and prod nginx) forwards
    // to the backend; this keeps Azure's redirect_uri on port 4200.
    window.location.href = `/api/v1/sso/login?orgId=${orgId}`;
  }
}
