/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { ApiService } from '@core/services/api.service';
import { NotificationService } from '@core/services/notification.service';
import { SharedModule } from '@shared/shared.module';

interface LoanRecord {
  id: string;
  employeeName: string;
  empCode: string;
  amount: number;
  reason: string;
  emiCount: number;
  remainingBalance: number;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Disbursed';
  requestedDate: string;
}

@Component({
  selector: 'nk-hr-loans',
  standalone: true,
  imports: [SharedModule],
  template: `
    <div class="page animate-fade-in">
      <header class="page-header">
        <div>
          <h1 class="sec-title">Employee Loans & Advances</h1>
          <p class="sec-sub">Review and approve employee loan and salary advance requests</p>
        </div>
        <div class="filter-row">
          <select [(ngModel)]="filterStatus" (ngModelChange)="applyFilter()">
            <option value="">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
            <option value="Disbursed">Disbursed</option>
          </select>
        </div>
      </header>

      <!-- Stats row -->
      <div class="stats-row mb-4">
        <div class="stat-card warn"><span class="stat-val">{{stats.pending}}</span><span class="stat-lbl">Pending</span></div>
        <div class="stat-card success"><span class="stat-val">{{stats.approved}}</span><span class="stat-lbl">Approved</span></div>
        <div class="stat-card danger"><span class="stat-val">{{stats.rejected}}</span><span class="stat-lbl">Rejected</span></div>
        <div class="stat-card info"><span class="stat-val">{{stats.disbursed}}</span><span class="stat-lbl">Disbursed</span></div>
      </div>

      <div class="card">
        <div class="table-responsive">
          <table class="tbl">
            <thead>
              <tr>
                <th>Employee</th><th>Amount</th><th>Reason</th>
                <th>EMIs</th><th>Balance</th><th>Requested</th>
                <th>Status</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let l of filteredLoans">
                <td>
                  <div><strong>{{l.employeeName}}</strong></div>
                  <div class="text-muted">{{l.empCode}}</div>
                </td>
                <td><strong>₹{{l.amount | number}}</strong></td>
                <td class="reason-cell">{{l.reason}}</td>
                <td>{{l.emiCount}} mo.</td>
                <td>₹{{l.remainingBalance | number}}</td>
                <td>{{l.requestedDate | date:'dd MMM yyyy'}}</td>
                <td>
                  <span class="chip"
                    [class.chip-warn]="l.status === 'Pending'"
                    [class.chip-success]="l.status === 'Approved' || l.status === 'Disbursed'"
                    [class.chip-danger]="l.status === 'Rejected'">
                    {{l.status}}
                  </span>
                </td>
                <td>
                  <div class="action-btns" *ngIf="l.status === 'Pending'">
                    <button class="btn-approve" (click)="updateStatus(l, 'Approved')" title="Approve">
                      <span class="material-icons-outlined">check_circle</span>
                    </button>
                    <button class="btn-reject" (click)="updateStatus(l, 'Rejected')" title="Reject">
                      <span class="material-icons-outlined">cancel</span>
                    </button>
                  </div>
                  <button class="btn-icon" *ngIf="l.status !== 'Pending'" title="View">
                    <span class="material-icons-outlined">visibility</span>
                  </button>
                </td>
              </tr>
              <tr *ngIf="filteredLoans.length === 0">
                <td colspan="8" class="empty">No loan records found.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page { padding: 24px; }
    .page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; }
    .filter-row select { padding: 10px 14px; border: 1px solid var(--border); border-radius: 8px; font-size: 14px; background: var(--surface); }
    .stats-row { display: grid; grid-template-columns: repeat(4,1fr); gap: 16px; }
    .stat-card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 16px; text-align: center; box-shadow: var(--shadow); }
    .stat-card.success { border-left: 4px solid var(--success-color, #22c55e); }
    .stat-card.danger  { border-left: 4px solid var(--danger-color,  #ef4444); }
    .stat-card.warn    { border-left: 4px solid var(--warn-color,    #f59e0b); }
    .stat-card.info    { border-left: 4px solid var(--brand-primary, #2D2580); }
    .stat-val { display: block; font-size: 28px; font-weight: 800; color: var(--brand-primary, #2D2580); }
    .stat-lbl { font-size: 11px; text-transform: uppercase; color: var(--text3); font-weight: 700; }
    .card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 20px; box-shadow: var(--shadow); }
    .mb-4 { margin-bottom: 1.5rem; }
    .tbl { width: 100%; border-collapse: collapse; font-size: 13px; }
    .tbl th { background: var(--surface2); padding: 10px 12px; text-align: left; font-weight: 700; color: var(--text2); font-size: 11px; text-transform: uppercase; }
    .tbl td { padding: 12px; border-bottom: 1px solid var(--border); }
    .chip { padding: 2px 10px; border-radius: 12px; font-size: 11px; font-weight: 700; }
    .chip-success { background: var(--success-bg, #e8faf0); color: var(--success-color, #22c55e); }
    .chip-warn    { background: var(--warn-bg,    #fff7ed); color: var(--warn-color,    #f59e0b); }
    .chip-danger  { background: var(--danger-bg,  #fef2f2); color: var(--danger-color,  #ef4444); }
    .text-muted { font-size: 11px; color: var(--text3); }
    .reason-cell { max-width: 160px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .action-btns { display: flex; gap: 8px; }
    .btn-approve { background: var(--success-bg, #e8faf0); border: none; border-radius: 6px; padding: 6px; cursor: pointer; color: var(--success-color, #22c55e); display: flex; align-items: center; }
    .btn-reject  { background: var(--danger-bg,  #fef2f2); border: none; border-radius: 6px; padding: 6px; cursor: pointer; color: var(--danger-color,  #ef4444); display: flex; align-items: center; }
    .btn-icon { background: none; border: none; cursor: pointer; color: var(--text3); padding: 4px; border-radius: 4px; }
    .btn-icon:hover { background: var(--surface2); }
    .empty { text-align: center; color: var(--text3); padding: 24px; }
  `]
})
export class HrLoansComponent implements OnInit {
  allLoans: LoanRecord[] = [];
  filteredLoans: LoanRecord[] = [];
  filterStatus = '';
  loading = false;
  stats = { pending: 0, approved: 0, rejected: 0, disbursed: 0 };

  constructor(private api: ApiService, private notify: NotificationService) {}

  ngOnInit(): void { this.loadLoans(); }

  loadLoans(): void {
    this.api.get<{ loans: LoanRecord[] }>('/payroll/loans/all').subscribe({
      next: r => {
        this.allLoans = r.loans || [];
        this.computeStats();
        this.applyFilter();
      },
      error: () => {
        this.allLoans = [];
        this.loading = false;
        this.notify.error('Could not load loans. Please try again.');
        this.computeStats();
      }
    });
  }

  computeStats(): void {
    this.stats = {
      pending:   this.allLoans.filter(l => l.status === 'Pending').length,
      approved:  this.allLoans.filter(l => l.status === 'Approved').length,
      rejected:  this.allLoans.filter(l => l.status === 'Rejected').length,
      disbursed: this.allLoans.filter(l => l.status === 'Disbursed').length
    };
  }

  applyFilter(): void {
    this.filteredLoans = this.filterStatus
      ? this.allLoans.filter(l => l.status === this.filterStatus)
      : [...this.allLoans];
  }

  updateStatus(loan: any, status: 'Approved' | 'Rejected'): void {
    this.allLoans = this.allLoans.map(l => l.id === loan.id ? { ...l, status } : l);
    this.computeStats();
    this.applyFilter();
    this.notify.success(`Loan ${status.toLowerCase()} successfully`);
    this.api.patch(`/payroll/loans/${loan._id}/status`, { status, notes: status === 'Rejected' ? 'Rejected by HR' : undefined })
      .subscribe({ error: () => this.notify.error('Failed to update loan status') });
  }
}
