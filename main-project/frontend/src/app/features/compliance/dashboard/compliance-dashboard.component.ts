/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ApiService } from '@core/services/api.service';
import { environment } from '@env/environment';
import { SharedModule } from '@shared/shared.module';

@Component({
  selector: 'nk-compliance-dashboard',
  standalone: true,
  imports: [SharedModule],
  template: `
    <div class="page animate-fade-in">
      <header class="page-header">
        <div class="header-main">
          <h1 class="sec-title">Statutory & Compliance Calendar</h1>
          <p class="sec-sub">May 2026 · Auto-tracked deadlines across all statutory obligations</p>
        </div>
        <div class="header-actions">
           <button class="btn-enterprise" (click)="loadStats()">
            <span class="material-icons-outlined">fact_check</span>
            Run Compliance Audit
          </button>
        </div>
      </header>

      <!-- Auto statutory calendar + challan generation -->
      <div class="card mb-4" style="padding:20px">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:14px">
          <div style="font-size:14px;font-weight:700;color:#0f172a">📅 Auto Statutory Calendar &amp; Challans</div>
          <div style="display:flex;align-items:center;gap:8px">
            <input type="month" [(ngModel)]="challanMonth" (change)="loadAutoCalendar()"
              style="padding:7px 10px;border:1px solid #d1d5db;border-radius:7px;font-size:13px">
            <button *ngFor="let c of challanTypes" class="btn-secondary" style="padding:7px 12px;font-size:12px"
              (click)="generateChallan(c.key)">{{c.label}} Challan</button>
          </div>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead><tr><th>Statutory Item</th><th>Category</th><th>Due Date</th><th>Status</th><th>Statute</th></tr></thead>
            <tbody>
              <tr *ngFor="let it of autoCalendar">
                <td class="bold-cell">{{it.item}}</td>
                <td>{{it.category}}</td>
                <td>{{it.dueDate | date:'mediumDate'}}</td>
                <td><span class="status-pill" [class.overdue]="it.status==='overdue'" [class.on_hold]="it.status==='due_soon'" [class.completed]="it.status==='upcoming'">{{it.status === 'due_soon' ? 'Due Soon' : (it.status | titlecase)}}</span></td>
                <td style="color:#64748b;font-size:12px">{{it.statute}}</td>
              </tr>
              <tr *ngIf="autoCalendar.length === 0"><td colspan="5" class="empty-cell">No statutory items for this period.</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="g4 mb-4">
        <div class="kpi" style="border-left: 4px solid var(--danger-color);">
          <div class="kpi-label">Overdue</div>
          <div class="kpi-val text-danger">{{stats.overdue}}</div>
          <div class="kpi-delta">Needs immediate action</div>
          <div class="kpi-icon">🚨</div>
        </div>
        <div class="kpi" style="border-left: 4px solid var(--warn-color);">
          <div class="kpi-label">Due in 7 days</div>
          <div class="kpi-val text-warn">{{stats.dueSoon7}}</div>
          <div class="kpi-delta">PF, ESI, PT</div>
          <div class="kpi-icon">⏳</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Due in 30 days</div>
          <div class="kpi-val">{{stats.dueMonth}}</div>
          <div class="kpi-delta">On track</div>
          <div class="kpi-icon">📅</div>
        </div>
        <div class="kpi" style="border-left: 4px solid var(--success-color);">
          <div class="kpi-label">Filed This Month</div>
          <div class="kpi-val text-success">{{stats.filedThisMonth}}</div>
          <div class="kpi-delta">✓ Completed</div>
          <div class="kpi-icon">✅</div>
        </div>
      </div>

      <div class="card mb-4">
        <div class="card-title"><span class="material-icons-outlined">event_available</span> Compliance Calendar — May 2026</div>
        <div class="table-responsive">
          <table class="tbl">
            <thead>
              <tr>
                <th>Statutory</th>
                <th>Due Date</th>
                <th>Liability</th>
                <th>Status</th>
                <th>Responsible</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let f of filings">
                <td><strong>{{f.filingType}}</strong></td>
                <td><strong [class.text-danger]="f.status === 'overdue'">{{f.dueDate | date:'mediumDate'}}</strong></td>
                <td>{{f.liability | currency:'INR':'symbol':'1.0-0'}}</td>
                <td>
                  <span class="chip" [class.chip-warn]="f.status === 'pending'" [class.chip-success]="f.status === 'filed'" [class.chip-danger]="f.status === 'overdue'">
                    {{f.status | uppercase}}
                  </span>
                </td>
                <td>{{f.responsible || 'HR + Finance'}}</td>
                <td>
                  <button class="btn-action" *ngIf="f.status !== 'filed'" (click)="markAsFiled(f.id)">
                    {{ f.status === 'overdue' ? 'File Now' : 'Mark Filed' }}
                  </button>
                  <button class="btn-icon" *ngIf="f.status === 'filed'"><span class="material-icons-outlined">check_circle</span></button>
                </td>
              </tr>
              <tr *ngIf="filings.length === 0">
                <td colspan="6" class="text-center text-muted py-4">No pending filings found</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="g2">
        <div class="card">
          <div class="card-title"><span class="material-icons-outlined">description</span> Statutory Registers (Non-IT)</div>
          <div class="card-sub">Export compliant documents for labor audits</div>
          <div class="register-list">
            <div class="register-item">
              <div class="reg-info">
                <strong>Form XVI — Muster Roll</strong>
                <p>Register of attendance for field sites.</p>
              </div>
              <button class="btn-ghost btn-sm" (click)="downloadRegister('muster-roll')">
                <span class="material-icons-outlined">download</span> Excel
              </button>
            </div>
            <div class="register-item">
              <div class="reg-info">
                <strong>Form XVII — Register of Wages</strong>
                <p>Statutory wage register for audit compliance.</p>
              </div>
              <button class="btn-ghost btn-sm" (click)="downloadRegister('wage-register')">
                <span class="material-icons-outlined">download</span> Excel
              </button>
            </div>
          </div>
        </div>

        <div class="card info-card">
          <div class="card-title"><span class="material-icons-outlined">info</span> Compliance Alerts</div>
          <div class="alert-item warn">
            <span class="alert-icon">⚠️</span>
            <div class="alert-text"><strong>PF ECR due in 7 days</strong> April liability ₹28.4L. Ensure bank funding is ready.</div>
          </div>
          <div class="alert-item danger">
            <span class="alert-icon">🚨</span>
            <div class="alert-text"><strong>CLRA Return — Q1 Overdue</strong> Maharashtra site. Penal risk: High. File immediately.</div>
          </div>
        </div>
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
      .kpi-val { font-size: 28px; font-weight: 800; color: var(--text); margin: 4px 0 2px; }
      .kpi-delta { font-size: 12px; font-weight: 600; color: var(--text3); }
      .kpi-icon { position: absolute; right: 16px; top: 50%; transform: translateY(-50%); font-size: 32px; opacity: .1; }
    }

    .card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 20px; box-shadow: var(--shadow); }
    .card-title { font-size: 15px; font-weight: 700; color: var(--text); margin-bottom: 4px; display: flex; align-items: center; gap: 8px; }
    .card-sub { font-size: 12px; color: var(--text3); margin-bottom: 16px; }

    .tbl { width: 100%; border-collapse: collapse; font-size: 13px; }
    .tbl th { background: var(--surface2); padding: 10px 16px; text-align: left; font-weight: 700; color: var(--text2); font-size: 11px; text-transform: uppercase; border-bottom: 1px solid var(--border); }
    .tbl td { padding: 14px 16px; border-bottom: 1px solid var(--border); color: var(--text); }

    .chip { padding: 2px 8px; border-radius: 10px; font-size: 11px; font-weight: 700; }
    .chip-warn { background: var(--warn-bg); color: var(--warn-color); }
    .chip-success { background: var(--success-bg); color: var(--success-color); }
    .chip-danger { background: var(--danger-bg); color: var(--danger-color); }

    .register-list { display: flex; flex-direction: column; gap: 12px; }
    .register-item { display: flex; justify-content: space-between; align-items: center; padding: 12px; background: var(--surface2); border-radius: 8px; }
    .reg-info strong { font-size: 13px; color: var(--brand-primary); display: block; }
    .reg-info p { font-size: 12px; color: var(--text2); margin: 2px 0 0; }
    
    .alert-item {
      display: flex; align-items: flex-start; gap: 12px; padding: 10px 12px; border-radius: 8px;
      margin-bottom: 8px; border: 1px solid;
      &.danger { background: var(--danger-bg); border-color: var(--danger-border); }
      &.warn { background: var(--warn-bg); border-color: var(--warn-border); }
      .alert-icon { font-size: 18px; }
      .alert-text { font-size: 12px; color: var(--text2); strong { display: block; color: var(--text); } }
    }

    .btn-action { background: var(--brand-gradient); color: #fff; border: none; padding: 6px 12px; border-radius: 6px; cursor: pointer; font-size: 11px; font-weight: 700; }
    .btn-ghost { background: transparent; border: 1px solid var(--border); color: var(--text2); padding: 8px 16px; border-radius: 8px; font-weight: 700; cursor: pointer; &:hover { background: #fff; } }
    .btn-sm { font-size: 12px; padding: 6px 12px; display: flex; align-items: center; gap: 4px; }
    .btn-icon { background: none; border: none; color: var(--success-color); cursor: pointer; }

    .text-danger { color: var(--danger-color); }
    .text-warn { color: var(--warn-color); }
    .text-success { color: var(--success-color); }
    .mb-4 { margin-bottom: 1.5rem; }
    .text-center { text-align: center; }
    .py-4 { padding: 1.5rem 0; }
  `]
})
export class ComplianceDashboardComponent implements OnInit {
  stats = { overdue: 0, dueSoon7: 0, dueMonth: 0, filedThisMonth: 0 };
  filings: any[] = [];
  autoCalendar: any[] = [];
  challanMonth = new Date().toISOString().slice(0, 7);
  challanTypes = [
    { key: 'pf-ecr', label: 'PF ECR' },
    { key: 'esi',    label: 'ESI' },
    { key: 'pt',     label: 'Prof. Tax' },
    { key: 'tds',    label: 'TDS' }
  ];

  constructor(private api: ApiService, private http: HttpClient) {}

  ngOnInit() {
    this.loadStats();
    this.loadFilings();
    this.loadAutoCalendar();
  }

  loadStats() {
    this.api.get<any>('/compliance/dashboard').subscribe(res => {
      this.stats = res;
    });
  }

  loadFilings() {
    this.api.get<any>('/compliance/calendar').subscribe(res => {
      this.filings = res.filings;
    });
  }

  loadAutoCalendar() {
    this.api.get<any>(`/compliance/calendar/auto?month=${this.challanMonth}`).subscribe({
      next: res => { this.autoCalendar = res.items || []; },
      error: () => { this.autoCalendar = []; }
    });
  }

  /** Generate a statutory challan (authenticated Blob → new tab). */
  generateChallan(type: string) {
    const url = `${environment.apiUrl}/compliance/challan/${type}?month=${this.challanMonth}`;
    this.http.get(url, { responseType: 'blob' }).subscribe({
      next: (blob) => {
        const obj = window.URL.createObjectURL(new Blob([blob], { type: 'text/html' }));
        window.open(obj, '_blank');
        setTimeout(() => window.URL.revokeObjectURL(obj), 10000);
      },
      error: () => {}
    });
  }

  markAsFiled(id: string) {
    if (confirm('Mark this filing as completed?')) {
      this.api.put(`/compliance/filings/${id}/filed`, {}).subscribe(() => {
        this.loadStats();
        this.loadFilings();
      });
    }
  }

  downloadRegister(type: string) {
    const siteId = prompt('Enter Site ID:');
    const month = prompt('Enter Month (YYYY-MM):', '2026-04');
    if (!siteId || !month) return;

    window.open(`${this.api.apiUrl}/compliance/registers/${type}?siteId=${siteId}&month=${month}`, '_blank');
  }
}
