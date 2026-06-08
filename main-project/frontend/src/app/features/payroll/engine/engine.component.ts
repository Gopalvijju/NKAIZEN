/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { SharedModule } from '@shared/shared.module';
import { PayrollService } from '@core/services/payroll.service';

@Component({
  selector: 'nk-payroll-engine',
  standalone: true,
  imports: [SharedModule],
  template: `
    <!-- eslint-disable @angular-eslint/template/label-has-associated-control, @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <div class="page-content">
      <div class="page-header">
        <h2>⚙️ AI-Powered Payroll Engine</h2>
        <p>7-step automated pipeline with Indian statutory compliance and anomaly detection</p>
      </div>

      <!-- Controls -->
      <div class="controls card">
        <div class="control-row">          <div class="control-group">
            <label>Payroll Month</label>
            <input type="month" [(ngModel)]="selectedMonth">
          </div>          <div class="control-group">
            <label>Division</label>
            <select [(ngModel)]="selectedDivision">
              <option value="NonIT">Non-IT Division</option>
            </select>
          </div>
          <button class="run-btn" (click)="runPayroll()" [disabled]="processing">
            {{processing ? '⏳ Processing...' : '▶ Run Payroll'}}
          </button>
        </div>
      </div>

      <!-- Pipeline steps -->
      <div class="pipeline-section">
        <div class="pipeline-step" *ngFor="let step of steps; let i = index" [class.done]="step.done" [class.active]="step.active" [class.ai]="step.ai">
          <div class="step-num">
            <span *ngIf="step.done" class="check">✓</span>
            <span *ngIf="!step.done && step.active" class="spin"></span>
            <span *ngIf="!step.done && !step.active">{{i + 1}}</span>
          </div>
          <div class="step-info">
            <div class="step-label">{{step.label}}</div>
            <div class="step-desc">{{step.desc}}</div>
          </div>
          <div class="step-status">
            <nk-chip [label]="step.done ? 'Done' : step.active ? 'Running…' : step.status" [variant]="step.done ? 'success' : step.active ? 'purple' : step.ai ? 'purple' : 'warn'"></nk-chip>
          </div>
        </div>
      </div>

      <!-- Run error -->
      <div class="run-error" *ngIf="runError">⚠️ {{runError}}</div>

      <!-- Run result summary -->
      <div class="result-banner" *ngIf="result">
        <div class="rb-title">✅ Payroll Run Complete</div>
        <div class="rb-stats">
          <div class="rb-item"><span class="rb-val">{{result.processed}}</span><span class="rb-lbl">Processed</span></div>
          <div class="rb-item"><span class="rb-val">{{result.flagged}}</span><span class="rb-lbl">Flagged</span></div>
          <div class="rb-item"><span class="rb-val">₹{{result.totalGross | number}}</span><span class="rb-lbl">Gross</span></div>
          <div class="rb-item"><span class="rb-val">₹{{result.totalNet | number}}</span><span class="rb-lbl">Net Payable</span></div>
        </div>
      </div>

      <!-- AI Flags -->
      <div class="card" *ngIf="aiFlags.length > 0" style="margin-top: 16px;">
        <h3>🤖 AI Anomaly Flags</h3>
        <nk-alert-banner *ngFor="let flag of aiFlags" [type]="flag.severity === 'critical' ? 'danger' : 'warn'" [title]="flag.empName + ' (' + flag.empCode + ')'" [message]="flag.flags[0]?.message"></nk-alert-banner>
      </div>

      <!-- Statutory Summary -->
      <div class="card" *ngIf="statutory" style="margin-top: 16px;">
        <h3>🔒 Statutory Deductions Summary</h3>
        <div class="stat-grid">
          <div class="stat-item"><div class="stat-label">PF (Employee)</div><div class="stat-val">₹{{statutory.pfEmployee | number}}</div></div>
          <div class="stat-item"><div class="stat-label">PF (Employer)</div><div class="stat-val">₹{{statutory.pfEmployer | number}}</div></div>
          <div class="stat-item"><div class="stat-label">ESI (Employee)</div><div class="stat-val">₹{{statutory.esiEmployee | number}}</div></div>
          <div class="stat-item"><div class="stat-label">ESI (Employer)</div><div class="stat-val">₹{{statutory.esiEmployer | number}}</div></div>
          <div class="stat-item"><div class="stat-label">Prof. Tax</div><div class="stat-val">₹{{statutory.pt | number}}</div></div>
          <div class="stat-item"><div class="stat-label">Total PF Liability</div><div class="stat-val highlight">₹{{statutory.totalPF | number}}</div></div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-content { padding: 24px; }
    .page-header h2 { font-size: 20px; font-weight: 700; margin-bottom: 4px; }
    .page-header p { font-size: 13px; color: #8a90a8; margin-bottom: 16px; }
    .card { background: #fff; border: 1px solid #e2e6f0; border-radius: 12px; padding: 16px; }
    .card h3 { font-size: 14px; font-weight: 600; margin-bottom: 12px; }
    .run-error { margin-top: 16px; padding: 14px 18px; background: #fef2f2; border: 1px solid #fca5a5; border-radius: 10px; color: #b91c1c; font-size: 13px; font-weight: 600; }
    .result-banner { margin-top: 16px; padding: 18px 20px; background: #f0fdf4; border: 1px solid #86efac; border-radius: 12px; }
    .rb-title { font-size: 15px; font-weight: 800; color: #15803d; margin-bottom: 14px; }
    .rb-stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
    .rb-item { display: flex; flex-direction: column; gap: 4px; padding: 12px; background: #fff; border: 1px solid #d1fae5; border-radius: 8px; text-align: center; }
    .rb-val { font-size: 18px; font-weight: 800; color: #0f172a; }
    .rb-lbl { font-size: 11px; color: #64748b; text-transform: uppercase; letter-spacing: 0.4px; }
    .controls { margin-bottom: 20px; }
    .control-row { display: flex; gap: 16px; align-items: flex-end; }
    .control-group { display: flex; flex-direction: column; gap: 4px; }
    .control-group label { font-size: 11px; font-weight: 500; color: #8a90a8; text-transform: uppercase; }
    .control-group input, .control-group select { padding: 8px 12px; border: 1px solid #e2e6f0; border-radius: 8px; font-size: 13px; }
    .run-btn { padding: 10px 24px; background: linear-gradient(135deg, #2D2580, #0F6E56); color: #fff; border: none; border-radius: 8px; font-size: 14px; font-weight: 600; cursor: pointer; margin-left: auto; }
    .run-btn:disabled { opacity: 0.5; }
    .pipeline-section { display: flex; flex-direction: column; gap: 6px; }
    .pipeline-step { display: flex; align-items: center; gap: 12px; padding: 12px 16px; border-radius: 8px; border: 1px solid #e2e6f0; background: #fff; transition: border-color 0.3s, background 0.3s, box-shadow 0.3s; }
    .pipeline-step.done { border-color: #16a34a; background: #f0fdf4; }
    .pipeline-step.active { border-color: #534AB7; background: #f5f3ff; box-shadow: 0 0 0 3px rgba(83,74,183,0.12); }
    .pipeline-step.ai { border-color: #afa9ec; background: #fafaff; }
    .step-num { width: 28px; height: 28px; border-radius: 50%; background: linear-gradient(135deg, #2D2580, #0F6E56); color: #fff; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700; flex-shrink: 0; transition: background 0.3s; }
    .pipeline-step.done .step-num { background: #16a34a; }
    .pipeline-step.active .step-num { background: #534AB7; }
    .step-num .check { font-size: 15px; line-height: 1; }
    .step-num .spin { width: 13px; height: 13px; border: 2px solid rgba(255,255,255,0.4); border-top-color: #fff; border-radius: 50%; display: inline-block; animation: nk-spin 0.7s linear infinite; }
    @keyframes nk-spin { to { transform: rotate(360deg); } }
    .step-info { flex: 1; }
    .step-label { font-size: 13px; font-weight: 600; color: #1a1d2e; }
    .step-desc { font-size: 11px; color: #8a90a8; }
    .stat-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
    .stat-item { padding: 10px; background: #f7f8fc; border-radius: 8px; text-align: center; }
    .stat-label { font-size: 10px; color: #8a90a8; text-transform: uppercase; margin-bottom: 4px; }
    .stat-val { font-size: 16px; font-weight: 700; color: #1a1d2e; }
    .stat-val.highlight { color: #2D2580; }
    @media (max-width: 768px) { .control-row { flex-direction: column; } .stat-grid { grid-template-columns: repeat(2, 1fr); } }
  `]
})
export class PayrollEngineComponent implements OnInit {
  selectedMonth = new Date().toISOString().slice(0, 7);
  selectedDivision = 'NonIT';
  processing = false;
  aiFlags: any[] = [];
  statutory: any = null;
  result: any = null;
  runError = '';

  steps = [
    { label: 'Attendance Lock', desc: 'Freeze biometric + manual data; OT flagged', status: 'Auto', done: false, active: false, ai: false },
    { label: 'Leaves, OT & Advances', desc: 'Fetch approved leaves, overtime, advances', status: 'Auto', done: false, active: false, ai: false },
    { label: 'Salary Structure Apply', desc: 'Grade/category-wise: Basic, HRA, DA, Allowances', status: 'Auto', done: false, active: false, ai: false },
    { label: '🤖 AI Anomaly Check', desc: 'Flag outliers, minimum wage violations, duplicates', status: 'AI Step', done: false, active: false, ai: true },
    { label: 'Statutory Deductions', desc: 'PF 12+12%, ESI 0.75+3.25%, PT, TDS, LWF', status: 'Auto', done: false, active: false, ai: false },
    { label: 'Payslip Generation', desc: 'PDF payslips, salary register, cost-center split', status: 'Auto', done: false, active: false, ai: false },
    { label: 'Bank File + Filings', desc: 'NEFT/RTGS bank file, PF ECR, ESI challan', status: '1-click', done: false, active: false, ai: false }
  ];

  constructor(private payrollService: PayrollService) {}

  ngOnInit() {
    this.loadStatutory();
  }

  runPayroll() {
    if (this.processing) return;           // guard against double-clicks
    this.processing = true;
    this.runError = '';
    this.result = null;
    this.steps.forEach(s => { s.done = false; s.active = true; });  // all steps light up while running

    // Run the real payroll. The HTTP response (~1s) drives completion — no fake
    // delays, no client-side loop that can hang.
    this.payrollService.runPayroll(this.selectedMonth, this.selectedDivision).subscribe({
      next: (res: any) => {
        this.steps.forEach(s => { s.done = true; s.active = false; });  // all 7 steps go green
        this.result = res.result || null;
        this.processing = false;
        this.loadStatutory();
        this.payrollService.getAiFlags(this.selectedMonth).subscribe({
          next: d => this.aiFlags = d.flaggedRecords || [],
          error: () => { this.aiFlags = []; }
        });
      },
      error: (err: any) => {
        this.steps.forEach(s => { s.active = false; });
        this.processing = false;
        this.runError = err.error?.error || 'Payroll run failed. Please try again.';
      }
    });
  }

  loadStatutory() {
    this.payrollService.getStatutorySummary(this.selectedMonth).subscribe({
      next: d => this.statutory = d.statutory,
      error: () => { this.statutory = null; }
    });
  }
}
