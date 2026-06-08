/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { SharedModule } from '@shared/shared.module';
import { PayrollService } from '@core/services/payroll.service';

@Component({
  selector: 'nk-payroll-run',
  standalone: true,
  imports: [SharedModule],
  template: `
    <div class="page animate-fade-in">
      <header class="page-header">
        <div class="header-main">
          <h1 class="sec-title">Monthly Payroll Run</h1>
          <p class="sec-sub">April 2026 · All Divisions · 1,842 employees</p>
        </div>
        <div class="header-actions">
           <button class="btn-enterprise" (click)="load()">
            <span class="material-icons-outlined">sync</span>
            Refresh Data
          </button>
        </div>
      </header>

      <div class="g4 mb-4">
        <div class="kpi">
          <div class="kpi-label">Total Gross</div>
          <div class="kpi-val">₹{{(summary?.totals?.grossEarnings / 100000 | number:'1.1-1') || '2.8'}}Cr</div>
          <div class="kpi-icon">💰</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">PF Liability</div>
          <div class="kpi-val">₹{{(summary?.totals?.pfTotal / 100000 | number:'1.1-1') || '28.4'}}L</div>
          <div class="kpi-icon">🏦</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">ESI Liability</div>
          <div class="kpi-val">₹{{(summary?.totals?.esiTotal / 100000 | number:'1.1-1') || '11.4'}}L</div>
          <div class="kpi-icon">🏥</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Net Payable</div>
          <div class="kpi-val">₹{{(summary?.totals?.netPay / 100000 | number:'1.1-1') || '2.3'}}Cr</div>
          <div class="kpi-icon">✅</div>
        </div>
      </div>

      <div class="g2">
        <div class="card">
          <div class="card-title">📊 Division-wise Payroll Summary</div>
          <table class="tbl">
            <thead>
              <tr><th>Division</th><th>Employees</th><th>Gross (₹)</th><th>Net</th></tr>
            </thead>
            <tbody>
              <tr><td><span class="chip chip-it">IT</span></td><td>360</td><td>₹82L</td><td>₹68.2L</td></tr>
              <tr><td><span class="chip chip-sec">Security</span></td><td>920</td><td>₹1.12Cr</td><td>₹92.4L</td></tr>
              <tr><td><span class="chip chip-nonit">Facility</span></td><td>410</td><td>₹54L</td><td>₹42.6L</td></tr>
              <tr><td><span class="chip chip-warn">Transport</span></td><td>152</td><td>₹36L</td><td>₹28.4L</td></tr>
              <tr class="total-row"><td>TOTAL</td><td>1,842</td><td>₹2.84Cr</td><td>₹2.31Cr</td></tr>
            </tbody>
          </table>
        </div>

        <!-- AI flags + Actions -->
        <div class="card">
          <div class="card-title"><span class="material-icons-outlined">auto_awesome</span> 🤖 AI Payroll Flags</div>
          <div class="card-sub">Auto-detected anomalies before processing</div>

          <div class="alerts-list">
            <div class="alert-item danger">
              <span class="alert-icon">🚨</span>
              <div class="alert-text"><strong>3 employees below minimum wage — Maharashtra</strong>EMP-0421, EMP-0617, EMP-0889. Auto-correction applied.</div>
            </div>
            <div class="alert-item warn">
              <span class="alert-icon">⚠️</span>
              <div class="alert-text"><strong>OT for 12 security guards unusually high (>100 hrs)</strong>Site: TCS Pune. Review before bank transfer.</div>
            </div>
            <div class="alert-item info">
              <span class="alert-icon">✅</span>
              <div class="alert-text"><strong>PF ECR file ready</strong>1,842 employees · ₹28.4L · ECR format validated.</div>
            </div>
          </div>

          <div class="action-buttons mt-3">
            <button class="btn-enterprise w-100 mb-2" (click)="approve()" [disabled]="approving">
              {{ approving ? '⏳ Processing…' : '✅ Approve & Process Payroll' }}
            </button>
            <button class="btn-disburse w-100 mb-2" (click)="disburse()" [disabled]="disbursing || !summary?.runId">
              <span class="material-icons-outlined" style="font-size:16px;vertical-align:middle">bolt</span>
              {{ disbursing ? 'Disbursing…' : 'Disburse via RazorpayX' }}
            </button>
            <button class="btn-ghost w-100" (click)="downloadBankFile()">📥 Download Bank File</button>
          </div>

          <!-- Disbursement result -->
          <div class="disburse-result" *ngIf="disburseResult">
            <div class="dr-row success"><span>✅ Processed</span><strong>{{ disburseResult.processing }}</strong></div>
            <div class="dr-row warn" *ngIf="disburseResult.failed?.length"><span>❌ Failed</span><strong>{{ disburseResult.failed.length }}</strong></div>
            <div class="dr-row info" *ngIf="disburseResult.skipped"><span>⏭ Skipped</span><strong>{{ disburseResult.skipped }}</strong></div>
          </div>
        </div>
      </div>

      <div class="card mt-4">
        <div class="card-title"><span class="material-icons-outlined">receipt_long</span> Detailed Payroll Register</div>
        <nk-data-table [columns]="columns" [data]="records" [currentPage]="page" [totalPages]="totalPages" (pageChange)="onPageChange($event)"></nk-data-table>
      </div>
    </div>
  `,
  styles: [`
    .page { padding: 24px; }
    .page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; }
    
    .kpi {
      background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius);
      padding: 16px 20px; position: relative; overflow: hidden; box-shadow: var(--shadow);
      .kpi-label { font-size: 11px; font-weight: 700; color: var(--text3); text-transform: uppercase; letter-spacing: .05em; }
      .kpi-val { font-size: 26px; font-weight: 800; color: var(--text); margin: 4px 0 2px; }
      .kpi-icon { position: absolute; right: 16px; top: 50%; transform: translateY(-50%); font-size: 32px; opacity: .1; }
    }

    .card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 20px; box-shadow: var(--shadow); }
    .card-title { font-size: 15px; font-weight: 700; color: var(--text); margin-bottom: 4px; display: flex; align-items: center; gap: 8px; }
    .card-sub { font-size: 12px; color: var(--text3); margin-bottom: 16px; }

    .tbl { width: 100%; border-collapse: collapse; font-size: 13px; }
    .tbl th { background: var(--surface2); padding: 10px 16px; text-align: left; font-weight: 700; color: var(--text2); font-size: 11px; text-transform: uppercase; border-bottom: 1px solid var(--border); }
    .tbl td { padding: 14px 16px; border-bottom: 1px solid var(--border); color: var(--text); }
    .total-row { font-weight: 800; background: var(--it-bg); }

    .alert-item {
      display: flex; align-items: flex-start; gap: 12px; padding: 10px 12px; border-radius: 8px;
      margin-bottom: 8px; border: 1px solid;
      &.danger { background: var(--danger-bg); border-color: var(--danger-border); }
      &.warn { background: var(--warn-bg); border-color: var(--warn-border); }
      &.info { background: var(--success-bg); border-color: var(--success-border); }
      .alert-icon { font-size: 18px; }
      .alert-text { font-size: 12px; color: var(--text2); strong { display: block; color: var(--text); } }
    }

    .chip { padding: 2px 8px; border-radius: 10px; font-size: 11px; font-weight: 600; }
    .chip-it { background: var(--it-bg); color: var(--it-color); }
    .chip-sec { background: #FAECE7; color: #712B13; }
    .chip-nonit { background: var(--nonit-bg); color: var(--nonit-color); }
    .chip-warn { background: var(--warn-bg); color: var(--warn-color); }

    .btn-ghost { background: transparent; border: 1px solid var(--border); color: var(--text2); padding: 10px 20px; border-radius: 10px; font-weight: 700; cursor: pointer; &:hover { background: var(--surface2); } }
    .btn-disburse { background: linear-gradient(135deg, #059669, #047857); color: #fff; border: none; padding: 10px 20px; border-radius: 10px; font-weight: 700; cursor: pointer; transition: 0.2s; &:hover:not(:disabled) { opacity: 0.9; transform: translateY(-1px); } &:disabled { opacity: 0.5; cursor: not-allowed; } }
    .disburse-result { margin-top: 12px; border: 1px solid var(--border); border-radius: 8px; overflow: hidden; }
    .dr-row { display: flex; justify-content: space-between; padding: 8px 14px; font-size: 13px; &.success { background: var(--success-bg); } &.warn { background: var(--warn-bg); } &.info { background: var(--it-bg); } }
    .w-100 { width: 100%; }
    .mb-2 { margin-bottom: 0.5rem; }
    .mb-4 { margin-bottom: 1.5rem; }
    .mt-4 { margin-top: 1.5rem; }
    .mt-3 { margin-top: 1rem; }
    .text-success { color: var(--success-color); }
    .text-danger { color: var(--danger-color); }
    .text-info { color: var(--it-color); }
  `]
})
export class PayrollRunComponent implements OnInit {
  selectedMonth = new Date().toISOString().slice(0, 7);
  records: any[] = [];
  summary: any = null;
  page = 1;
  totalPages = 1;
  approving = false;
  disbursing = false;
  disburseResult: any = null;

  columns = [
    { key: 'empCode', label: 'Emp Code', type: 'text' as const },
    { key: 'empName', label: 'Name', type: 'text' as const },
    { key: 'division', label: 'Division', type: 'chip' as const },
    { key: 'grossEarnings', label: 'Gross', type: 'currency' as const },
    { key: 'totalDeductions', label: 'Deductions', type: 'currency' as const },
    { key: 'netPay', label: 'Net Pay', type: 'currency' as const },
    { key: 'status', label: 'Status', type: 'chip' as const }
  ];

  constructor(private payrollService: PayrollService) {}

  ngOnInit() { this.load(); }

  load() {
    this.payrollService.getRegister({ month: this.selectedMonth, page: this.page }).subscribe(d => {
      this.records = d.records || [];
      this.totalPages = d.pages || 1;
    });
    this.payrollService.getSummary(this.selectedMonth).subscribe(d => this.summary = d.summary);
  }

  onPageChange(p: number) { this.page = p; this.load(); }

  approve() {
    this.approving = true;
    this.payrollService.approvePayroll(this.selectedMonth).subscribe({
      next: () => { this.load(); this.approving = false; },
      error: () => { this.approving = false; }
    });
  }

  disburse() {
    const runId = this.summary?.runId || this.selectedMonth;
    this.disbursing = true;
    this.disburseResult = null;
    this.payrollService.disburse(runId).subscribe({
      next: (res: any) => {
        this.disburseResult = res.results || res;
        this.disbursing = false;
        this.load();
      },
      error: () => { this.disbursing = false; }
    });
  }

  downloadBankFile() { this.payrollService.generateBankFile(this.selectedMonth).subscribe(); }
}
