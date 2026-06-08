/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { SharedModule } from '@shared/shared.module';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment';

@Component({
  selector: 'nk-me-leave',
  standalone: true,
  imports: [SharedModule, RouterModule],
  template: `
    <div class="me-container animate-fade-in">
      <div class="page-header">
        <div>
          <a routerLink="/me" class="back-link">
            <span class="material-icons-outlined">arrow_back</span> My Portal
          </a>
          <h1 class="page-title">Leave Management</h1>
          <p class="page-subtitle">Your leave balance and request history</p>
        </div>
      </div>

      <div *ngIf="loading" class="loading-state">
        <div class="spinner"></div><p>Loading leave data...</p>
      </div>

      <div *ngIf="!loading">
        <div class="balance-row">
          <div class="balance-card" style="border-top: 4px solid #6366f1">
            <div class="balance-label">Casual Leave</div>
            <div class="balance-days" style="color:#6366f1">{{ leaveBalance.casual ?? 0 }}</div>
            <div class="balance-sub">days remaining</div>
          </div>
          <div class="balance-card" style="border-top: 4px solid #10b981">
            <div class="balance-label">Sick Leave</div>
            <div class="balance-days" style="color:#10b981">{{ leaveBalance.sick ?? 0 }}</div>
            <div class="balance-sub">days remaining</div>
          </div>
          <div class="balance-card" style="border-top: 4px solid #f59e0b">
            <div class="balance-label">Annual Leave</div>
            <div class="balance-days" style="color:#f59e0b">{{ leaveBalance.annual ?? 0 }}</div>
            <div class="balance-sub">days remaining</div>
          </div>
        </div>

        <div class="section-card">
          <h2 class="section-title">Apply for Leave</h2>
          <div *ngIf="successMsg" class="alert-success">{{ successMsg }}</div>
          <div *ngIf="errorMsg" class="alert-error">{{ errorMsg }}</div>
          <form (ngSubmit)="submitLeave()" #leaveForm="ngForm" class="leave-form">
            <div class="form-row">
              <div class="form-group">
                <label>Leave Type</label>
                <select name="leaveType" [(ngModel)]="form.leaveType" required>
                  <option value="">Select type</option>
                  <option value="casual">Casual</option>
                  <option value="sick">Sick</option>
                  <option value="annual">Annual</option>
                  <option value="optional">Optional</option>
                </select>
              </div>
              <div class="form-group">
                <label>From Date</label>
                <input type="date" name="fromDate" [(ngModel)]="form.fromDate" required>
              </div>
              <div class="form-group">
                <label>To Date</label>
                <input type="date" name="toDate" [(ngModel)]="form.toDate" required>
              </div>
            </div>
            <div class="form-group">
              <label>Reason</label>
              <textarea name="reason" [(ngModel)]="form.reason" rows="3" placeholder="Briefly describe your reason..." required></textarea>
            </div>
            <button type="submit" class="btn-primary" [disabled]="submitting || leaveForm.invalid">
              {{ submitting ? 'Submitting...' : 'Submit Request' }}
            </button>
          </form>
        </div>

        <div class="section-card">
          <h2 class="section-title">Request History</h2>
          <div *ngIf="requests.length === 0" class="empty-state">No leave requests found.</div>
          <table *ngIf="requests.length > 0" class="data-table">
            <thead>
              <tr>
                <th>Type</th><th>From</th><th>To</th><th>Days</th><th>Reason</th><th class="text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let r of requests">
                <td class="type-cell">{{ r.leaveType | titlecase }}</td>
                <td>{{ r.fromDate | date:'dd MMM yyyy' }}</td>
                <td>{{ r.toDate | date:'dd MMM yyyy' }}</td>
                <td class="text-center">{{ r.days }}</td>
                <td class="reason-cell">{{ r.reason }}</td>
                <td class="text-center">
                  <span [class]="'status-badge status-' + (r.status || 'pending')">{{ r.status || 'Pending' }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .me-container { padding: 24px; max-width: 960px; }
    .page-header { margin-bottom: 24px; }
    .back-link { display: inline-flex; align-items: center; gap: 4px; font-size: 13px; color: #6366f1; text-decoration: none; margin-bottom: 8px; }
    .back-link:hover { color: #4f46e5; }
    .page-title { font-size: 24px; font-weight: 700; color: #111827; margin: 0; }
    .page-subtitle { font-size: 14px; color: #6b7280; margin: 4px 0 0; }
    .loading-state { text-align: center; padding: 48px; color: #6b7280; }
    .spinner { width: 40px; height: 40px; border: 3px solid #e5e7eb; border-top-color: #6366f1; border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 16px; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .balance-row { display: flex; gap: 16px; margin-bottom: 24px; flex-wrap: wrap; }
    .balance-card { flex: 1; min-width: 140px; background: #ffffff; border-radius: 12px; padding: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); text-align: center; }
    .balance-label { font-size: 13px; color: #6b7280; font-weight: 500; }
    .balance-days { font-size: 40px; font-weight: 800; line-height: 1.1; margin: 8px 0 4px; }
    .balance-sub { font-size: 12px; color: #9ca3af; }
    .section-card { background: #ffffff; border-radius: 12px; padding: 24px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); margin-bottom: 20px; }
    .section-title { font-size: 17px; font-weight: 700; color: #111827; margin: 0 0 16px; }
    .alert-success { background: #d1fae5; color: #065f46; border-radius: 8px; padding: 10px 14px; margin-bottom: 12px; font-size: 14px; }
    .alert-error { background: #fee2e2; color: #991b1b; border-radius: 8px; padding: 10px 14px; margin-bottom: 12px; font-size: 14px; }
    .leave-form { display: flex; flex-direction: column; gap: 14px; }
    .form-row { display: flex; gap: 14px; flex-wrap: wrap; }
    .form-group { display: flex; flex-direction: column; gap: 5px; flex: 1; min-width: 160px; }
    .form-group label { font-size: 13px; font-weight: 500; color: #374151; }
    .form-group select, .form-group input, .form-group textarea { border: 1px solid #d1d5db; border-radius: 8px; padding: 9px 12px; font-size: 14px; color: #111827; outline: none; width: 100%; box-sizing: border-box; }
    .form-group select:focus, .form-group input:focus, .form-group textarea:focus { border-color: #6366f1; box-shadow: 0 0 0 3px rgba(99,102,241,0.1); }
    .btn-primary { background: #6366f1; color: #ffffff; border: none; border-radius: 8px; padding: 10px 24px; font-size: 14px; font-weight: 600; cursor: pointer; align-self: flex-start; }
    .btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
    .empty-state { text-align: center; padding: 24px; color: #9ca3af; }
    .data-table { width: 100%; border-collapse: collapse; }
    .data-table thead th { background: #f9fafb; padding: 10px 14px; font-size: 12px; font-weight: 600; text-transform: uppercase; color: #6b7280; border-bottom: 1px solid #e5e7eb; }
    .data-table tbody td { padding: 12px 14px; font-size: 13px; color: #374151; border-bottom: 1px solid #f3f4f6; }
    .data-table tbody tr:last-child td { border-bottom: none; }
    .text-center { text-align: center; }
    .type-cell { font-weight: 600; text-transform: capitalize; }
    .reason-cell { max-width: 200px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .status-badge { padding: 3px 10px; border-radius: 20px; font-size: 12px; font-weight: 600; text-transform: capitalize; }
    .status-approved { background: #d1fae5; color: #065f46; }
    .status-pending { background: #fef3c7; color: #92400e; }
    .status-rejected { background: #fee2e2; color: #991b1b; }
  `]
})
export class LeaveComponent implements OnInit {
  leaveBalance: any = {};
  requests: any[] = [];
  loading = true;
  submitting = false;
  successMsg = '';
  errorMsg = '';
  form = { leaveType: '', fromDate: '', toDate: '', reason: '' };

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.http.get<any>(`${environment.apiUrl}/me/leave`).subscribe({
      next: (res) => {
        this.leaveBalance = res.leaveBalance || {};
        this.requests = res.requests || [];
        this.loading = false;
      },
      error: () => { this.loading = false; }
    });
  }

  submitLeave(): void {
    this.submitting = true;
    this.successMsg = '';
    this.errorMsg = '';
    this.http.post<any>(`${environment.apiUrl}/me/leave`, this.form).subscribe({
      next: () => {
        this.successMsg = 'Leave request submitted successfully.';
        this.form = { leaveType: '', fromDate: '', toDate: '', reason: '' };
        this.submitting = false;
        this.ngOnInit();
      },
      error: (err) => {
        this.errorMsg = err?.error?.message || 'Failed to submit leave request.';
        this.submitting = false;
      }
    });
  }
}
