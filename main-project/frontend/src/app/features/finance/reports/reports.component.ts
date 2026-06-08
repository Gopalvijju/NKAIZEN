/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { SharedModule } from '@shared/shared.module';
import moment from 'moment';

@Component({
  selector: 'nk-finance-reports',
  standalone: true,
  imports: [SharedModule],
  template: `
    <div class="reports-container animate-fade-in">
      <header class="page-header">
        <div class="header-main">
          <h1>Financial Intelligence Reports</h1>
          <p>Enterprise Treasury & Reconciliation Portal</p>
        </div>
        <div class="header-actions">
          <button class="btn-outline-sm" (click)="downloadAll('zip')">
            <span class="material-icons-outlined">archive</span> Export All Logs
          </button>
        </div>
      </header>

      <div class="report-grid">
        <div class="report-card" *ngFor="let r of reportTypes">
          <div class="report-icon-wrapper" [class]="r.color">
            <span class="material-icons-outlined">{{r.icon}}</span>
          </div>
          <div class="report-content">
            <h3>{{r.title}}</h3>
            <p>{{r.desc}}</p>
          </div>
          <div class="report-actions">
            <button class="action-btn pdf" (click)="downloadReport(r, 'pdf')">
               <span class="material-icons-outlined">picture_as_pdf</span> PDF
            </button>
            <button class="action-btn xls" (click)="downloadReport(r, 'xls')">
               <span class="material-icons-outlined">table_view</span> XLS
            </button>
          </div>
        </div>
      </div>

      <div class="ledger-section card mt-4">
        <div class="card-header">
          <h3>Recent General Ledger Entries</h3>
          <span class="badge">Live Sync</span>
        </div>
        <div class="table-responsive">
          <table class="premium-table">
            <thead>
              <tr>
                <th>Transaction Date</th>
                <th>Narration / Description</th>
                <th>Cost Center</th>
                <th>Debit (₹)</th>
                <th>Credit (₹)</th>
                <th class="text-center">Action</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let entry of ledgerEntries">
                <td class="date-cell">{{entry.date | date:'dd MMM yyyy'}}</td>
                <td><strong>{{entry.desc}}</strong></td>
                <td><span class="tag">{{entry.module}}</span></td>
                <td class="debit">{{entry.debit | number}}</td>
                <td class="credit">{{entry.credit | number}}</td>
                <td class="text-center">
                   <button class="btn-icon" (click)="viewVoucher(entry)"><span class="material-icons-outlined">visibility</span></button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host { --bg: #f9fafb; --text: #1f2937; }
    .reports-container { padding: 30px; background: var(--bg); min-height: 100vh; font-family: 'Outfit', sans-serif; }
    
    .page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px; }
    .header-main h1 { font-size: 28px; font-weight: 800; color: #111827; margin: 0; }
    .header-main p { color: #6b7280; font-size: 14px; margin: 4px 0 0; }

    .report-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 24px; }
    .report-card { background: #fff; border-radius: 16px; border: 1px solid #e5e7eb; padding: 24px; display: flex; flex-direction: column; transition: 0.3s; box-shadow: 0 1px 3px rgba(0,0,0,0.05); }
    .report-card:hover { transform: translateY(-5px); box-shadow: 0 12px 20px -5px rgba(0,0,0,0.1); }
    
    /* ICON ALIGNMENT FIX */
    .report-icon-wrapper { width: 56px; height: 56px; border-radius: 14px; display: flex; align-items: center; justify-content: center; margin-bottom: 20px; }
    .report-icon-wrapper .material-icons-outlined { font-size: 28px; }
    
    .revenue { background: #ecfdf5; color: #059669; }
    .outstanding { background: #fef2f2; color: #dc2626; }
    .payroll { background: #eff6ff; color: #2563eb; }
    .tax { background: #fffbeb; color: #d97706; }

    .report-content h3 { font-size: 16px; font-weight: 800; color: #111827; margin: 0 0 8px; }
    .report-content p { font-size: 13px; color: #6b7280; margin: 0 0 24px; line-height: 1.5; }

    .report-actions { display: flex; gap: 8px; margin-top: auto; }
    .action-btn { flex: 1; display: flex; align-items: center; justify-content: center; gap: 6px; padding: 10px; border-radius: 8px; border: 1px solid #e5e7eb; background: #fff; font-size: 11px; font-weight: 800; cursor: pointer; transition: 0.2s; }
    .action-btn .material-icons-outlined { font-size: 16px; }
    .action-btn.pdf:hover { background: #fef2f2; border-color: #dc2626; color: #dc2626; }
    .action-btn.xls:hover { background: #ecfdf5; border-color: #059669; color: #059669; }

    .card { background: #fff; border-radius: 16px; border: 1px solid #e5e7eb; box-shadow: 0 1px 3px rgba(0,0,0,0.05); }
    .card-header { padding: 24px; border-bottom: 1px solid #f3f4f6; display: flex; justify-content: space-between; align-items: center; }
    .card-header h3 { margin: 0; font-size: 18px; font-weight: 800; }

    .premium-table { width: 100%; border-collapse: collapse; }
    .premium-table th { background: #f9fafb; padding: 16px 24px; text-align: left; font-size: 11px; font-weight: 800; color: #6b7280; text-transform: uppercase; border-bottom: 1px solid #e5e7eb; }
    .premium-table td { padding: 16px 24px; border-bottom: 1px solid #f3f4f6; font-size: 14px; color: #374151; }
    
    .date-cell { font-family: 'JetBrains Mono', monospace; font-weight: 600; color: #2563eb; }
    .tag { background: #f3f4f6; padding: 4px 10px; border-radius: 6px; font-size: 11px; font-weight: 700; color: #4b5563; }
    .debit { color: #dc2626; font-weight: 700; }
    .credit { color: #059669; font-weight: 700; }

    .btn-outline-sm { display: flex; align-items: center; gap: 8px; padding: 10px 18px; border-radius: 8px; border: 1px solid #d1d5db; background: #fff; font-size: 13px; font-weight: 700; cursor: pointer; }
    .btn-icon { background: none; border: none; color: #9ca3af; cursor: pointer; padding: 6px; border-radius: 6px; }
    .btn-icon:hover { background: #f3f4f6; color: #000; }
    .badge { background: #ecfdf5; color: #059669; padding: 4px 12px; border-radius: 20px; font-size: 10px; font-weight: 800; text-transform: uppercase; }

    .mt-4 { margin-top: 2rem; }
    .text-center { text-align: center; }
    .animate-fade-in { animation: fadeIn 0.4s ease-out; }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
  `]
})
export class FinanceReportsComponent implements OnInit {
  reportTypes = [
    { title: 'Revenue Analysis', desc: 'Monthly billing vs collections with variance tracking.', icon: 'payments', color: 'revenue' },
    { title: 'Aging Report', desc: 'Detailed breakdown of outstanding invoices by client.', icon: 'hourglass_top', color: 'outstanding' },
    { title: 'Payroll Summary', desc: 'CTC analysis, statutory liability, and net payouts.', icon: 'account_balance_wallet', color: 'payroll' },
    { title: 'Tax Liability', desc: 'Consolidated report for GST, TDS, and PT filings.', icon: 'gavel', color: 'tax' }
  ];

  ledgerEntries = [
    { date: new Date(), desc: 'Payroll Disbursement - May 2026', module: 'Payroll', debit: 1245000, credit: 0 },
    { date: new Date(), desc: 'Client Payment - Tech Park Phase II', module: 'CRM', debit: 0, credit: 450000 },
    { date: moment().subtract(1, 'day').toDate(), desc: 'Statutory Deposit - PF/ESI April', module: 'Compliance', debit: 185000, credit: 0 }
  ];

  constructor() {}
  ngOnInit() {}

  downloadReport(report: any, format: string) {
    const filename = `${report.title.replace(/ /g, '_')}_${moment().format('MMM_YYYY')}.${format}`;
    this.executeDownload(filename, `Enterprise Financial Data for ${report.title}`);
  }

  downloadAll(format: string) {
    this.executeDownload(`FINANCE_FULL_ARCHIVE.${format}`, 'Full financial logs and ledger export');
  }

  private executeDownload(filename: string, content: string) {
    const blob = new Blob([content], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  }

  viewVoucher(entry: any) {
    alert(`Opening Digital Voucher for: ${entry.desc}`);
  }
}
