/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component } from '@angular/core';
import { SharedModule } from '@shared/shared.module';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment';

@Component({
  selector: 'nk-me-change-password',
  standalone: true,
  imports: [SharedModule, RouterModule],
  template: `
    <div class="me-container animate-fade-in">
      <div class="page-header">
        <a routerLink="/me" class="back-link">
          <span class="material-icons-outlined">arrow_back</span> My Portal
        </a>
        <h1 class="page-title">Change Password</h1>
        <p class="page-subtitle">Update your account password</p>
      </div>
      <div class="form-card">
        <div *ngIf="successMsg" class="alert-success">{{ successMsg }}</div>
        <div *ngIf="errorMsg" class="alert-error">{{ errorMsg }}</div>
        <form (ngSubmit)="submit()" #pwForm="ngForm">
          <div class="form-group">
            <label>Current Password</label>
            <input type="password" name="currentPassword" [(ngModel)]="currentPassword" required placeholder="Enter current password">
          </div>
          <div class="form-group">
            <label>New Password</label>
            <input type="password" name="newPassword" [(ngModel)]="newPassword" required minlength="8" placeholder="Min 8 characters">
          </div>
          <div class="form-group">
            <label>Confirm New Password</label>
            <input type="password" name="confirmPassword" [(ngModel)]="confirmPassword" required placeholder="Repeat new password">
          </div>
          <div *ngIf="mismatch" class="alert-error">Passwords do not match.</div>
          <button type="submit" class="btn-primary" [disabled]="submitting || pwForm.invalid">
            {{ submitting ? 'Updating...' : 'Update Password' }}
          </button>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .me-container { padding: 24px; max-width: 480px; }
    .page-header { margin-bottom: 24px; }
    .back-link { display: inline-flex; align-items: center; gap: 4px; font-size: 13px; color: #6366f1; text-decoration: none; margin-bottom: 8px; }
    .back-link:hover { color: #4f46e5; }
    .page-title { font-size: 24px; font-weight: 700; color: #111827; margin: 0; }
    .page-subtitle { font-size: 14px; color: #6b7280; margin: 4px 0 0; }
    .form-card { background: #ffffff; border-radius: 12px; padding: 28px; box-shadow: 0 1px 4px rgba(0,0,0,0.08); display: flex; flex-direction: column; gap: 14px; }
    .alert-success { background: #d1fae5; color: #065f46; border-radius: 8px; padding: 10px 14px; font-size: 14px; }
    .alert-error { background: #fee2e2; color: #991b1b; border-radius: 8px; padding: 10px 14px; font-size: 14px; }
    .form-group { display: flex; flex-direction: column; gap: 5px; }
    .form-group label { font-size: 13px; font-weight: 500; color: #374151; }
    .form-group input { border: 1px solid #d1d5db; border-radius: 8px; padding: 10px 12px; font-size: 14px; color: #111827; outline: none; width: 100%; box-sizing: border-box; }
    .form-group input:focus { border-color: #6366f1; box-shadow: 0 0 0 3px rgba(99,102,241,0.1); }
    .btn-primary { background: #6366f1; color: #ffffff; border: none; border-radius: 8px; padding: 11px 24px; font-size: 14px; font-weight: 600; cursor: pointer; margin-top: 4px; }
    .btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
  `]
})
export class ChangePasswordComponent {
  currentPassword = '';
  newPassword = '';
  confirmPassword = '';
  submitting = false;
  mismatch = false;
  successMsg = '';
  errorMsg = '';

  constructor(private http: HttpClient) {}

  submit(): void {
    this.mismatch = false;
    this.successMsg = '';
    this.errorMsg = '';
    if (this.newPassword !== this.confirmPassword) {
      this.mismatch = true;
      return;
    }
    this.submitting = true;
    this.http.put<any>(`${environment.apiUrl}/me/change-password`, {
      currentPassword: this.currentPassword,
      newPassword: this.newPassword
    }).subscribe({
      next: () => {
        this.successMsg = 'Password updated successfully.';
        this.currentPassword = '';
        this.newPassword = '';
        this.confirmPassword = '';
        this.submitting = false;
      },
      error: (err) => {
        this.errorMsg = err?.error?.message || 'Failed to update password.';
        this.submitting = false;
      }
    });
  }
}
