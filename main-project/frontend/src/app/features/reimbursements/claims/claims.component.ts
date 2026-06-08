/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment';
import { SharedModule } from '@shared/shared.module';

interface Claim {
  _id: string;
  amount: number;
  category: string;
  description: string;
  billDate: string;
  status: 'pending' | 'approved' | 'rejected' | 'paid';
  financeRemarks?: string;
  processedAt?: string;
  createdAt: string;
}

@Component({
  selector: 'nk-claims',
  standalone: true,
  imports: [SharedModule],
  template: `
    <div class="claims-page">
      <header class="page-header">
        <div>
          <h1 class="page-title">My Reimbursements</h1>
          <p class="page-sub">Track and manage your expense claims</p>
        </div>
        <button class="btn-submit" (click)="goToSubmit()">
          <span class="material-icons-outlined" style="font-size:18px;vertical-align:middle;margin-right:6px;">add_circle_outline</span>
          Submit New Claim
        </button>
      </header>

      <div class="stats-row">
        <div class="stat-card">
          <span class="stat-val">{{ stats.total }}</span>
          <span class="stat-lbl">Total Claims</span>
        </div>
        <div class="stat-card warn">
          <span class="stat-val">{{ stats.pending }}</span>
          <span class="stat-lbl">Pending</span>
        </div>
        <div class="stat-card success">
          <span class="stat-val">₹{{ stats.approvedAmount.toLocaleString('en-IN') }}</span>
          <span class="stat-lbl">Approved Amount</span>
        </div>
        <div class="stat-card info">
          <span class="stat-val">{{ stats.paid }}</span>
          <span class="stat-lbl">Paid</span>
        </div>
      </div>

      <div class="table-card">
        <div *ngIf="loading" class="empty-state">Loading claims…</div>
        <div *ngIf="!loading && claims.length === 0" class="empty-state">No claims found. Submit your first claim.</div>
        <div *ngIf="!loading && claims.length > 0" class="table-responsive">
          <table class="tbl">
            <thead>
              <tr>
                <th>Date</th>
                <th>Category</th>
                <th>Description</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Remarks</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let c of claims">
                <td>{{ c.billDate | date:'dd MMM yyyy' }}</td>
                <td class="category-cell">{{ c.category | titlecase }}</td>
                <td class="desc-cell">{{ c.description }}</td>
                <td class="amount-cell">₹{{ c.amount.toLocaleString('en-IN') }}</td>
                <td><span class="pill" [ngClass]="'pill-' + c.status">{{ c.status | titlecase }}</span></td>
                <td class="remarks-cell">{{ c.financeRemarks || '—' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .claims-page { padding: 24px; max-width: 1200px; margin: 0 auto; }
    .page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; }
    .page-title { margin: 0 0 4px; font-size: 22px; font-weight: 700; color: #1e293b; }
    .page-sub { margin: 0; font-size: 13px; color: #64748b; }
    .btn-submit { display: inline-flex; align-items: center; background: #2D2580; color: #ffffff; border: none; border-radius: 8px; padding: 10px 18px; font-size: 14px; font-weight: 600; cursor: pointer; }
    .btn-submit:hover { background: #221d6e; }
    .stats-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 24px; }
    .stat-card { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 20px 16px; text-align: center; box-shadow: 0 1px 4px rgba(0,0,0,0.06); }
    .stat-card.warn { border-left: 4px solid #f59e0b; }
    .stat-card.success { border-left: 4px solid #10b981; }
    .stat-card.info { border-left: 4px solid #2563eb; }
    .stat-val { display: block; font-size: 26px; font-weight: 800; color: #2D2580; }
    .stat-lbl { display: block; font-size: 11px; text-transform: uppercase; color: #94a3b8; font-weight: 700; margin-top: 4px; }
    .table-card { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 20px; box-shadow: 0 1px 4px rgba(0,0,0,0.06); }
    .table-responsive { overflow-x: auto; }
    .tbl { width: 100%; border-collapse: collapse; font-size: 13px; }
    .tbl th { background: #f8fafc; padding: 10px 12px; text-align: left; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase; border-bottom: 1px solid #e2e8f0; }
    .tbl td { padding: 12px; border-bottom: 1px solid #f1f5f9; color: #334155; }
    .tbl tbody tr:last-child td { border-bottom: none; }
    .category-cell { font-weight: 600; color: #475569; }
    .desc-cell { max-width: 200px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .amount-cell { font-weight: 700; color: #1e293b; }
    .remarks-cell { max-width: 160px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: #64748b; font-size: 12px; }
    .pill { padding: 3px 10px; border-radius: 12px; font-size: 11px; font-weight: 700; }
    .pill-pending { background: #fff7ed; color: #f59e0b; }
    .pill-approved { background: #ecfdf5; color: #10b981; }
    .pill-rejected { background: #fef2f2; color: #ef4444; }
    .pill-paid { background: #eff6ff; color: #2563eb; }
    .empty-state { text-align: center; padding: 40px; color: #94a3b8; font-size: 14px; }
  `]
})
export class ClaimsComponent implements OnInit {
  claims: Claim[] = [];
  loading = true;
  stats = { total: 0, pending: 0, approvedAmount: 0, paid: 0 };

  constructor(private http: HttpClient, private router: Router) {}

  ngOnInit(): void {
    this.http.get<{ claims: Claim[] }>(`${environment.apiUrl}/reimbursement/claims`).subscribe({
      next: r => {
        this.claims = r.claims || [];
        this.computeStats();
        this.loading = false;
      },
      error: () => {
        this.claims = [];
        this.loading = false;
      }
    });
  }

  computeStats(): void {
    this.stats = {
      total: this.claims.length,
      pending: this.claims.filter(c => c.status === 'pending').length,
      approvedAmount: this.claims
        .filter(c => c.status === 'approved')
        .reduce((sum, c) => sum + c.amount, 0),
      paid: this.claims.filter(c => c.status === 'paid').length
    };
  }

  goToSubmit(): void {
    this.router.navigate(['/reimbursements/submit']);
  }
}
