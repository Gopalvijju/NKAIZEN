/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { SharedModule } from '@shared/shared.module';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment';

@Component({
  selector: 'nk-me-payslips',
  standalone: true,
  imports: [SharedModule, RouterModule],
  template: `
    <div class="me-container animate-fade-in">
      <div class="page-header">
        <div>
          <a routerLink="/me" class="back-link">
            <span class="material-icons-outlined">arrow_back</span> My Portal
          </a>
          <h1 class="page-title">My Payslips</h1>
          <p class="page-subtitle">Your salary history and payslip records</p>
        </div>
      </div>

      <div *ngIf="loading" class="loading-state">
        <div class="spinner"></div>
        <p>Loading payslips...</p>
      </div>

      <div *ngIf="!loading" class="card">
        <div *ngIf="payslips.length === 0" class="empty-state">
          <span class="material-icons-outlined empty-icon">receipt_long</span>
          <p>No payslips found.</p>
        </div>
        <table *ngIf="payslips.length > 0" class="data-table">
          <thead>
            <tr>
              <th>Month</th>
              <th class="text-right">Gross Pay</th>
              <th class="text-right">Deductions</th>
              <th class="text-right">Net Pay</th>
              <th class="text-center">Status</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let p of payslips">
              <td class="month-cell">{{ formatMonth(p.month) }}</td>
              <td class="text-right amount">{{ formatCurrency(p.grossPay) }}</td>
              <td class="text-right amount deduction">{{ formatCurrency((p.grossPay || 0) - (p.netPay || 0)) }}</td>
              <td class="text-right amount net">{{ formatCurrency(p.netPay) }}</td>
              <td class="text-center">
                <span [class]="'status-badge status-' + (p.status || 'pending')">
                  {{ p.status || 'Pending' }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
  styles: [`
    .me-container { padding: 24px; max-width: 900px; }
    .page-header { margin-bottom: 24px; }
    .back-link { display: inline-flex; align-items: center; gap: 4px; font-size: 13px; color: #6366f1; text-decoration: none; margin-bottom: 8px; }
    .back-link:hover { color: #4f46e5; }
    .page-title { font-size: 24px; font-weight: 700; color: #111827; margin: 0; }
    .page-subtitle { font-size: 14px; color: #6b7280; margin: 4px 0 0; }
    .loading-state { text-align: center; padding: 48px; color: #6b7280; }
    .spinner { width: 40px; height: 40px; border: 3px solid #e5e7eb; border-top-color: #6366f1; border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 16px; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .card { background: #ffffff; border-radius: 12px; padding: 0; box-shadow: 0 1px 3px rgba(0,0,0,0.08); overflow: hidden; }
    .empty-state { text-align: center; padding: 48px; color: #9ca3af; }
    .empty-icon { font-size: 48px; display: block; margin-bottom: 8px; }
    .data-table { width: 100%; border-collapse: collapse; }
    .data-table thead th { background: #f9fafb; padding: 12px 16px; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: #6b7280; border-bottom: 1px solid #e5e7eb; }
    .data-table tbody tr { border-bottom: 1px solid #f3f4f6; }
    .data-table tbody tr:last-child { border-bottom: none; }
    .data-table tbody td { padding: 14px 16px; font-size: 14px; color: #374151; }
    .text-right { text-align: right; }
    .text-center { text-align: center; }
    .month-cell { font-weight: 600; color: #111827; }
    .amount { font-family: monospace; font-size: 14px; }
    .deduction { color: #ef4444; }
    .net { color: #10b981; font-weight: 700; }
    .status-badge { padding: 3px 10px; border-radius: 20px; font-size: 12px; font-weight: 600; text-transform: capitalize; }
    .status-paid { background: #d1fae5; color: #065f46; }
    .status-pending { background: #fef3c7; color: #92400e; }
    .status-processed { background: #dbeafe; color: #1e40af; }
  `]
})
export class PayslipsComponent implements OnInit {
  payslips: any[] = [];
  loading = true;

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.http.get<any>(`${environment.apiUrl}/me/payslips`).subscribe({
      next: (res) => { this.payslips = res.payslips || []; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  formatMonth(month: string): string {
    if (!month) return '—';
    const d = new Date(month + '-01');
    return d.toLocaleString('en-IN', { month: 'short', year: 'numeric' });
  }

  formatCurrency(amount: number): string {
    if (amount == null) return '₹0';
    return '₹' + amount.toLocaleString('en-IN');
  }
}
