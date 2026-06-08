/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment';
import { SharedModule } from '@shared/shared.module';

@Component({
  selector: 'nk-finance-collections',
  standalone: true,
  imports: [SharedModule],
  template: `
    <!-- eslint-disable @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <div style="padding:24px;background:#f8fafc;min-height:100%">
      <div class="page-header">
        <div>
          <h1 class="page-title">Collections & Invoicing</h1>
          <p class="page-subtitle">Billing, payments, and outstanding receivables</p>
        </div>
        <button class="btn-secondary" (click)="load()">
          <span class="material-icons-outlined">refresh</span> Refresh
        </button>
      </div>

      <!-- Summary cards -->
      <div class="summary-row" *ngIf="summary">
        <div class="sc"><div class="sc-val">₹{{summary.totalBilled | number}}</div><div class="sc-lbl">Total Billed</div></div>
        <div class="sc"><div class="sc-val" style="color:#16a34a">₹{{summary.totalCollected | number}}</div><div class="sc-lbl">Collected</div></div>
        <div class="sc"><div class="sc-val" style="color:#dc2626">₹{{summary.totalOutstanding | number}}</div><div class="sc-lbl">Outstanding</div></div>
        <div class="sc"><div class="sc-val">{{summary.collectionRate}}%</div><div class="sc-lbl">Collection Rate</div></div>
      </div>

      <div class="card" style="margin-top:16px">
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr><th>Invoice #</th><th>Client</th><th>Total</th><th>Paid</th><th>Outstanding</th><th>Status</th><th>Due</th><th>Actions</th></tr>
            </thead>
            <tbody>
              <tr *ngFor="let inv of invoices">
                <td class="bold">{{inv.invoiceNumber}}</td>
                <td>{{inv.clientName}}</td>
                <td>₹{{inv.totalAmount | number}}</td>
                <td>₹{{inv.paidAmount | number}}</td>
                <td>₹{{inv.outstanding | number}}</td>
                <td><span class="status-pill" [class]="(inv.status || '').toLowerCase()">{{inv.status}}</span></td>
                <td>{{inv.dueDate ? (inv.dueDate | date:'mediumDate') : '—'}}</td>
                <td>
                  <button class="link-btn" (click)="viewInvoice(inv)">PDF</button>
                  <button class="link-btn danger" *ngIf="inv.outstanding > 0" (click)="sendReminder(inv)">Remind</button>
                </td>
              </tr>
              <tr *ngIf="loading"><td colspan="8" class="empty-cell">Loading invoices…</td></tr>
              <tr *ngIf="!loading && error"><td colspan="8" class="empty-cell" style="color:#dc2626">{{error}} <button class="link-btn" (click)="load()">Retry</button></td></tr>
              <tr *ngIf="!loading && !error && invoices.length === 0"><td colspan="8" class="empty-cell">No invoices yet.</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="toast" *ngIf="toast">{{toast}}</div>
    </div>
  `,
  styles: [`
    .summary-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-top: 16px; }
    .sc { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.05); }
    .sc-val { font-size: 22px; font-weight: 800; color: #0f172a; }
    .sc-lbl { font-size: 12px; color: #64748b; margin-top: 4px; }
    .bold { font-weight: 700; color: #0f172a; }
    .link-btn { background: none; border: none; color: #1e5fa8; font-weight: 600; font-size: 12px; cursor: pointer; margin-right: 8px; }
    .link-btn.danger { color: #dc2626; }
    .toast { position: fixed; bottom: 24px; right: 24px; background: #16a34a; color: #fff; padding: 12px 18px; border-radius: 10px; font-size: 13px; font-weight: 600; box-shadow: 0 8px 24px rgba(0,0,0,0.15); }
  `]
})
export class FinanceCollectionsComponent implements OnInit {
  summary: any = null;
  invoices: any[] = [];
  loading = true;
  error = '';
  toast = '';

  constructor(private http: HttpClient) {}

  ngOnInit() { this.load(); }

  load() {
    this.loading = true;
    this.error = '';
    this.http.get<any>(`${environment.apiUrl}/finance/collections`).subscribe({
      next: (r) => { this.summary = r.summary; this.invoices = r.invoices || []; this.loading = false; },
      error: () => { this.error = 'Failed to load collections.'; this.loading = false; }
    });
  }

  // Fetch the invoice HTML (authenticated) and open it as a safe Blob URL.
  viewInvoice(inv: any) {
    this.http.get(`${environment.apiUrl}/finance/invoices/${inv.id}/pdf`, { responseType: 'blob' }).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(new Blob([blob], { type: 'text/html' }));
        window.open(url, '_blank');
        setTimeout(() => window.URL.revokeObjectURL(url), 10000);
      },
      error: () => this.showToast('Could not open invoice')
    });
  }

  sendReminder(inv: any) {
    this.http.post(`${environment.apiUrl}/finance/invoices/${inv.id}/reminder`, {}).subscribe({
      next: () => this.showToast(`Reminder sent for ${inv.invoiceNumber}`),
      error: () => this.showToast('Failed to send reminder')
    });
  }

  private showToast(msg: string) { this.toast = msg; setTimeout(() => this.toast = '', 3000); }
}
