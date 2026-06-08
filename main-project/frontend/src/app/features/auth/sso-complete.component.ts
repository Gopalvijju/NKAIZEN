/* eslint-disable @typescript-eslint/no-explicit-any -- query param from redirect */
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { SharedModule } from '@shared/shared.module';

@Component({
  selector: 'nk-sso-complete',
  standalone: true,
  imports: [SharedModule],
  template: `
    <div class="sso-wrap">
      <div *ngIf="error" class="sso-error">
        <span class="material-icons-outlined">error_outline</span>
        <h2>SSO Login Failed</h2>
        <p>{{ error }}</p>
        <button (click)="router.navigate(['/login'])">Back to Login</button>
      </div>
      <div *ngIf="!error" class="sso-loading">
        <div class="spinner"></div>
        <p>Completing sign-in...</p>
      </div>
    </div>
  `,
  styles: [`
    .sso-wrap { display: flex; align-items: center; justify-content: center; height: 100vh; background: #f9fafb; }
    .sso-loading, .sso-error { text-align: center; }
    .sso-error .material-icons-outlined { font-size: 48px; color: #ef4444; }
    .sso-error h2 { color: #111827; margin: 8px 0 4px; }
    .sso-error p { color: #6b7280; margin-bottom: 16px; }
    .sso-error button { background: #6366f1; color: #fff; border: none; border-radius: 8px; padding: 10px 20px; cursor: pointer; font-size: 14px; }
    .spinner { width: 40px; height: 40px; border: 3px solid #e5e7eb; border-top-color: #6366f1; border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 16px; }
    @keyframes spin { to { transform: rotate(360deg); } }
  `]
})
export class SsoCompleteComponent implements OnInit {
  error = '';

  constructor(private route: ActivatedRoute, public router: Router) {}

  ngOnInit(): void {
    const token = this.route.snapshot.queryParamMap.get('token');
    const err   = this.route.snapshot.queryParamMap.get('error');

    if (err) {
      this.error = 'SSO login failed. Please try again or use email/password.';
      return;
    }

    if (!token) {
      this.error = 'No token received from SSO provider.';
      return;
    }

    // Store under the same key the auth service and interceptor use
    localStorage.setItem('nk_token', token);

    // Decode JWT payload (base64) to build the user object auth guards expect
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const user = {
        _id:   payload.id  || payload._id || payload.sub,
        orgId: payload.orgId,
        role:  payload.role  || 'employee',
        email: payload.email || '',
        name:  payload.name  || payload.email || 'SSO User',
        ssoProvider: 'azure_ad'
      };
      localStorage.setItem('nk_user', JSON.stringify(user));
    } catch (_) {
      // Non-fatal — user object missing, guard will redirect to login if needed
    }

    this.router.navigate(['/dashboard']);
  }
}
