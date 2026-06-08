import { Component, OnInit } from '@angular/core';
import { SharedModule } from '@shared/shared.module';
import { PayrollService } from '@core/services/payroll.service';
import { AuthService } from '@core/services/auth.service';

interface Loan {
  id: string;
  amount: number;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Disbursed';
  requestedDate: string;
  emiCount: number;
  remainingBalance: number;
}

@Component({
  selector: 'nk-loans',
  standalone: true,
  imports: [SharedModule],
  template: `
    <!-- eslint-disable @angular-eslint/template/label-has-associated-control, @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <div class="page animate-fade-in">
      <header class="page-header">
        <div class="header-main">
          <h1 class="sec-title">Loan & Advance Requests</h1>
          <p class="sec-sub">Submit and track your loan applications based on your salary.</p>
        </div>
        <div class="header-actions">
          <button class="btn-enterprise" (click)="showRequestForm = true">
            <span class="material-icons-outlined">add</span>
            New Loan Request
          </button>
        </div>
      </header>

      <div class="g2 mb-4" *ngIf="showRequestForm">
        <div class="card request-form animate-slide-up">
          <div class="card-title">Submit New Request</div>
          <div class="form-grid">
            <div class="form-group">              <label>Amount Requested (₹)</label>
              <input type="number" [(ngModel)]="newLoan.amount" placeholder="e.g. 50000">
              <small>Maximum eligible: ₹{{maxEligibleAmount}} (2x Gross Salary)</small>
            </div>
            <div class="form-group">              <label>Tenure (EMIs)</label>
              <select [(ngModel)]="newLoan.emiCount">
                <option [value]="3">3 Months</option>
                <option [value]="6">6 Months</option>
                <option [value]="12">12 Months</option>
              </select>
            </div>
            <div class="form-group full-width">              <label>Reason for Loan</label>
              <textarea [(ngModel)]="newLoan.reason" rows="3" placeholder="Describe the purpose..."></textarea>
            </div>
          </div>
          <div class="form-actions">
            <button class="btn-ghost" (click)="showRequestForm = false">Cancel</button>
            <button class="btn-enterprise" (click)="submitRequest()">Submit Application</button>
          </div>
        </div>

        <div class="card info-card">
          <div class="card-title"><span class="material-icons-outlined">info</span> Loan Guidelines</div>
          <ul class="guidelines">
            <li>Maximum loan amount is 2 times your monthly gross salary.</li>
            <li>Interest rate of 0% for employee welfare loans.</li>
            <li>Repayment will be auto-deducted from monthly payroll.</li>
            <li>Only one active loan is permitted at a time.</li>
            <li>Processing time: 3-5 business days.</li>
          </ul>
        </div>
      </div>

      <div class="card">
        <div class="card-title">Your Loan History</div>
        <div class="table-responsive">
          <table class="tbl">
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Amount</th>
                <th>Requested On</th>
                <th>EMIs</th>
                <th>Remaining</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let loan of loans">
                <td><strong>#{{loan.id}}</strong></td>
                <td>₹{{loan.amount | number}}</td>
                <td>{{loan.requestedDate | date:'mediumDate'}}</td>
                <td>{{loan.emiCount}}</td>
                <td>₹{{loan.remainingBalance | number}}</td>
                <td>
                  <span class="chip" [class.chip-warn]="loan.status === 'Pending'" [class.chip-success]="loan.status === 'Approved' || loan.status === 'Disbursed'" [class.chip-danger]="loan.status === 'Rejected'">
                    <span class="dot" [class.dot-orange]="loan.status === 'Pending'" [class.dot-green]="loan.status === 'Approved' || loan.status === 'Disbursed'" [class.dot-red]="loan.status === 'Rejected'"></span>
                    {{loan.status}}
                  </span>
                </td>
                <td>
                  <button class="btn-icon" *ngIf="loan.status === 'Pending'"><span class="material-icons-outlined">cancel</span></button>
                  <button class="btn-icon" *ngIf="loan.status !== 'Pending'"><span class="material-icons-outlined">visibility</span></button>
                </td>
              </tr>
              <tr *ngIf="loans.length === 0">
                <td colspan="7" class="text-center text-muted py-4">No loan history found.</td>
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
    
    .card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 20px; box-shadow: var(--shadow); }
    .card-title { font-size: 15px; font-weight: 700; color: var(--text); margin-bottom: 16px; display: flex; align-items: center; gap: 8px; }

    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 20px; }
    .form-group { display: flex; flex-direction: column; gap: 6px; }
    .form-group.full-width { grid-column: span 2; }
    .form-group label { font-size: 12px; font-weight: 700; color: var(--text2); }
    .form-group input, .form-group select, .form-group textarea {
      padding: 10px 12px; border: 1px solid var(--border); border-radius: 8px; font-size: 14px; outline: none; background: var(--surface2);
      &:focus { border-color: var(--brand-mid); background: var(--surface); }
    }
    .form-group small { font-size: 11px; color: var(--text3); }

    .form-actions { display: flex; justify-content: flex-end; gap: 12px; }
    .btn-ghost { background: transparent; border: 1px solid var(--border); color: var(--text2); padding: 10px 20px; border-radius: 10px; font-weight: 700; cursor: pointer; &:hover { background: var(--surface2); } }

    .guidelines { padding-left: 20px; margin: 0; }
    .guidelines li { font-size: 13px; color: var(--text2); margin-bottom: 8px; }

    .tbl { width: 100%; border-collapse: collapse; font-size: 13px; }
    .tbl th { background: var(--surface2); padding: 10px 16px; text-align: left; font-weight: 700; color: var(--text2); font-size: 11px; text-transform: uppercase; border-bottom: 1px solid var(--border); }
    .tbl td { padding: 14px 16px; border-bottom: 1px solid var(--border); color: var(--text); }

    .chip { padding: 2px 10px; border-radius: 12px; font-size: 11px; font-weight: 700; display: inline-flex; align-items: center; gap: 6px; }
    .chip-warn { background: var(--warn-bg); color: var(--warn-color); }
    .chip-success { background: var(--success-bg); color: var(--success-color); }
    .chip-danger { background: var(--danger-bg); color: var(--danger-color); }
    .dot { width: 6px; height: 6px; border-radius: 50%; }
    .dot-orange { background: var(--warn-color); }
    .dot-green { background: var(--success-color); }
    .dot-red { background: var(--danger-color); }

    .btn-icon { background: none; border: none; color: var(--text3); cursor: pointer; padding: 4px; border-radius: 4px; &:hover { background: var(--surface2); color: var(--brand-primary); } }
    .mb-4 { margin-bottom: 1.5rem; }
    .text-center { text-align: center; }
    .py-4 { padding-top: 1.5rem; padding-bottom: 1.5rem; }
  `]
})
export class LoanRequestComponent implements OnInit {
  loans: Loan[] = [];
  showRequestForm = false;
  newLoan = { amount: 0, emiCount: 6, reason: '' };
  maxEligibleAmount = 42000; // Mocked

  constructor(private payrollService: PayrollService, private authService: AuthService) {}

  ngOnInit(): void {
    this.loadLoans();
  }

  loadLoans() {
    // In a real app, fetch from service
    this.loans = [
      { id: 'LR-1021', amount: 25000, requestedDate: '2026-04-12', emiCount: 6, remainingBalance: 12500, status: 'Disbursed', reason: 'Medical Emergency' },
      { id: 'LR-1088', amount: 15000, requestedDate: '2026-05-01', emiCount: 3, remainingBalance: 15000, status: 'Pending', reason: 'Home Repairs' }
    ];
  }

  submitRequest() {
    if (this.newLoan.amount <= 0 || !this.newLoan.reason) return;
    
    // In a real app, call service
    const loan: Loan = {
      id: 'LR-' + Math.floor(Math.random() * 1000 + 1000),
      amount: this.newLoan.amount,
      requestedDate: new Date().toISOString(),
      emiCount: this.newLoan.emiCount,
      remainingBalance: this.newLoan.amount,
      status: 'Pending',
      reason: this.newLoan.reason
    };
    
    this.loans.unshift(loan);
    this.showRequestForm = false;
    this.newLoan = { amount: 0, emiCount: 6, reason: '' };
    alert('Loan application submitted successfully!');
  }
}
