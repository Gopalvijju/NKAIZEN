/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment';
import { SharedModule } from '@shared/shared.module';

@Component({
  selector: 'nk-submit-claim',
  standalone: true,
  imports: [SharedModule],
  template: `
    <div class="submit-page">
      <header class="page-header">
        <div>
          <h1 class="page-title">Submit Reimbursement Claim</h1>
          <p class="page-sub">Fill in the details for your expense claim</p>
        </div>
      </header>

      <div class="form-card" *ngIf="!submitted">
        <form #claimForm="ngForm" (ngSubmit)="onSubmit(claimForm)" novalidate>
          <div class="form-group">
            <label class="form-label">Category <span class="required">*</span></label>
            <select name="category" [(ngModel)]="form.category" required class="form-control">
              <option value="" disabled>Select category</option>
              <option value="travel">Travel</option>
              <option value="food">Food</option>
              <option value="accommodation">Accommodation</option>
              <option value="medical">Medical</option>
              <option value="communication">Communication</option>
              <option value="other">Other</option>
            </select>
            <span class="field-error" *ngIf="claimForm.submitted && !form.category">Category is required.</span>
          </div>

          <div class="form-group">
            <label class="form-label">Amount (₹) <span class="required">*</span></label>
            <input type="number" name="amount" [(ngModel)]="form.amount" required min="1"
              class="form-control" placeholder="Enter amount in rupees" />
            <span class="field-error" *ngIf="claimForm.submitted && (!form.amount || form.amount <= 0)">Enter a valid amount greater than 0.</span>
          </div>

          <div class="form-group">
            <label class="form-label">Bill Date <span class="required">*</span></label>
            <input type="date" name="billDate" [(ngModel)]="form.billDate" required
              class="form-control" [max]="today" />
            <span class="field-error" *ngIf="claimForm.submitted && !form.billDate">Bill date is required.</span>
          </div>

          <div class="form-group">
            <label class="form-label">Description <span class="required">*</span></label>
            <textarea name="description" [(ngModel)]="form.description" required rows="3"
              class="form-control" placeholder="Briefly describe the expense"></textarea>
            <span class="field-error" *ngIf="claimForm.submitted && !form.description">Description is required.</span>
          </div>

          <div *ngIf="errorMsg" class="error-banner">{{ errorMsg }}</div>

          <div class="form-actions">
            <button type="button" class="btn-back" (click)="goBack()">Back</button>
            <button type="submit" class="btn-submit" [disabled]="submitting">
              {{ submitting ? 'Submitting…' : 'Submit Claim' }}
            </button>
          </div>
        </form>
      </div>

      <div class="success-card" *ngIf="submitted">
        <span class="material-icons-outlined success-icon">check_circle</span>
        <h2 class="success-title">Claim Submitted Successfully</h2>
        <p class="success-msg">Your reimbursement claim has been submitted and is pending review by finance.</p>
        <button class="btn-back-claims" (click)="goBack()">Back to My Claims</button>
      </div>
    </div>
  `,
  styles: [`
    .submit-page { padding: 24px; max-width: 680px; margin: 0 auto; }
    .page-header { margin-bottom: 24px; }
    .page-title { margin: 0 0 4px; font-size: 22px; font-weight: 700; color: #1e293b; }
    .page-sub { margin: 0; font-size: 13px; color: #64748b; }
    .form-card { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 28px; box-shadow: 0 1px 4px rgba(0,0,0,0.06); }
    .form-group { margin-bottom: 20px; }
    .form-label { display: block; font-size: 13px; font-weight: 600; color: #374151; margin-bottom: 6px; }
    .required { color: #ef4444; }
    .form-control { width: 100%; box-sizing: border-box; padding: 10px 12px; border: 1px solid #d1d5db; border-radius: 8px; font-size: 14px; color: #1e293b; background: #f9fafb; outline: none; }
    .form-control:focus { border-color: #2D2580; background: #ffffff; box-shadow: 0 0 0 3px rgba(45,37,128,0.1); }
    textarea.form-control { resize: vertical; }
    .field-error { display: block; margin-top: 4px; font-size: 12px; color: #ef4444; }
    .error-banner { background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 10px 14px; color: #ef4444; font-size: 13px; margin-bottom: 16px; }
    .form-actions { display: flex; gap: 12px; justify-content: flex-end; margin-top: 8px; }
    .btn-back { padding: 10px 20px; background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 14px; font-weight: 600; color: #475569; cursor: pointer; }
    .btn-back:hover { background: #e2e8f0; }
    .btn-submit { padding: 10px 24px; background: #2D2580; border: none; border-radius: 8px; font-size: 14px; font-weight: 600; color: #ffffff; cursor: pointer; }
    .btn-submit:hover:not(:disabled) { background: #221d6e; }
    .btn-submit:disabled { opacity: 0.6; cursor: not-allowed; }
    .success-card { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 48px 28px; text-align: center; box-shadow: 0 1px 4px rgba(0,0,0,0.06); }
    .success-icon { font-size: 56px; color: #10b981; display: block; margin-bottom: 16px; }
    .success-title { margin: 0 0 12px; font-size: 20px; font-weight: 700; color: #1e293b; }
    .success-msg { margin: 0 0 28px; color: #64748b; font-size: 14px; }
    .btn-back-claims { padding: 12px 28px; background: #2D2580; border: none; border-radius: 8px; font-size: 14px; font-weight: 600; color: #ffffff; cursor: pointer; }
    .btn-back-claims:hover { background: #221d6e; }
  `]
})
export class SubmitClaimComponent {
  form = { category: '', amount: 0, billDate: '', description: '' };
  today = new Date().toISOString().split('T')[0];
  submitting = false;
  submitted = false;
  errorMsg = '';

  constructor(private http: HttpClient, private router: Router) {}

  onSubmit(f: any): void {
    if (f.invalid || this.form.amount <= 0) return;
    this.submitting = true;
    this.errorMsg = '';
    this.http.post(`${environment.apiUrl}/reimbursement/claims`, {
      category: this.form.category,
      amount: this.form.amount,
      billDate: this.form.billDate,
      description: this.form.description
    }).subscribe({
      next: () => {
        this.submitting = false;
        this.submitted = true;
      },
      error: () => {
        this.submitting = false;
        this.errorMsg = 'Failed to submit claim. Please try again.';
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/reimbursements']);
  }
}
