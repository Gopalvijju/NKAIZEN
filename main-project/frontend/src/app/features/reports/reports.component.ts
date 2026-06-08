/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ApiService } from '@core/services/api.service';
import { environment } from '@env/environment';
import { SharedModule } from '@shared/shared.module';

interface EmployeeReport {
  total: number;
  active: number;
  inactive: number;
  divisionBreakdown: { _id: string; count: number }[];
  sectorBreakdown: { _id: string; count: number }[];
}

interface ProjectReport {
  total: number;
  statusBreakdown: Record<string, number>;
  projects: { name: string; status: string; clientName: string; startDate: string }[];
}

interface SalesReport {
  total: number;
  totalValue: number;
  stageBreakdown: Record<string, number>;
  leads: { title?: string; companyName?: string; stage: string; value?: number; estimatedValue?: number; probability: number }[];
}

@Component({
  selector: 'nk-reports',
  standalone: true,
  imports: [SharedModule],
  template: `
    <div class="page animate-fade-in">
      <header class="page-header">
        <div>
          <h1 class="sec-title">Reports</h1>
          <p class="sec-sub">Organisation-wide reports — Employee, Project, Sales &amp; Attendance</p>
        </div>
        <button class="btn-primary" (click)="downloadCsv()">
          <span class="material-icons-outlined">download</span> Download CSV
        </button>
      </header>

      <!-- Tab bar -->
      <div class="tab-bar mb-4">
        <button [class.active]="activeTab === 'employee'" (click)="switchTab('employee')">
          <span class="material-icons-outlined">groups</span> Employee Report
        </button>
        <button [class.active]="activeTab === 'project'" (click)="switchTab('project')">
          <span class="material-icons-outlined">folder_special</span> Project Report
        </button>
        <button [class.active]="activeTab === 'sales'" (click)="switchTab('sales')">
          <span class="material-icons-outlined">trending_up</span> Sales Report
        </button>
      </div>

      <!-- Loading -->
      <div class="loading" *ngIf="loading">
        <span class="material-icons-outlined spin">autorenew</span> Loading report…
      </div>

      <!-- Error state -->
      <div class="empty-state" *ngIf="activeTab === 'employee' && !emp && !loading && error">
        <span class="material-icons-outlined">error_outline</span>
        <p>{{error}}</p>
        <button class="btn-enterprise" (click)="switchTab(activeTab)">Retry</button>
      </div>
      <div class="empty-state" *ngIf="activeTab === 'project' && !proj && !loading && error">
        <span class="material-icons-outlined">error_outline</span>
        <p>{{error}}</p>
        <button class="btn-enterprise" (click)="switchTab(activeTab)">Retry</button>
      </div>
      <div class="empty-state" *ngIf="activeTab === 'sales' && !sales && !loading && error">
        <span class="material-icons-outlined">error_outline</span>
        <p>{{error}}</p>
        <button class="btn-enterprise" (click)="switchTab(activeTab)">Retry</button>
      </div>

      <!-- Employee Report -->
      <div *ngIf="activeTab === 'employee' && emp && !loading">
        <div class="g4 mb-4">
          <div class="kpi-box"><span class="kpi-val">{{emp.total}}</span><span class="kpi-lbl">Total Employees</span></div>
          <div class="kpi-box success"><span class="kpi-val">{{emp.active}}</span><span class="kpi-lbl">Active</span></div>
          <div class="kpi-box danger"><span class="kpi-val">{{emp.inactive}}</span><span class="kpi-lbl">Inactive / Exited</span></div>
          <div class="kpi-box info"><span class="kpi-val">{{emp.divisionBreakdown.length}}</span><span class="kpi-lbl">Divisions</span></div>
        </div>
        <div class="g2">
          <div class="card">
            <div class="card-title"><span class="material-icons-outlined">donut_small</span> By Division</div>
            <table class="tbl">
              <thead><tr><th>Division</th><th>Count</th></tr></thead>
              <tbody>
                <tr *ngFor="let d of emp.divisionBreakdown">
                  <td>{{d._id || 'Unknown'}}</td><td><strong>{{d.count}}</strong></td>
                </tr>
                <tr *ngIf="emp.divisionBreakdown.length === 0"><td colspan="2" class="empty">No data</td></tr>
              </tbody>
            </table>
          </div>
          <div class="card">
            <div class="card-title"><span class="material-icons-outlined">category</span> By Sector</div>
            <table class="tbl">
              <thead><tr><th>Sector</th><th>Count</th></tr></thead>
              <tbody>
                <tr *ngFor="let s of emp.sectorBreakdown">
                  <td>{{s._id || 'Unknown'}}</td><td><strong>{{s.count}}</strong></td>
                </tr>
                <tr *ngIf="emp.sectorBreakdown.length === 0"><td colspan="2" class="empty">No data</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Project Report -->
      <div *ngIf="activeTab === 'project' && proj && !loading">
        <div class="g4 mb-4">
          <div class="kpi-box"><span class="kpi-val">{{proj.total}}</span><span class="kpi-lbl">Total Projects</span></div>
          <div class="kpi-box success"><span class="kpi-val">{{proj.statusBreakdown['active'] || 0}}</span><span class="kpi-lbl">Active</span></div>
          <div class="kpi-box info"><span class="kpi-val">{{proj.statusBreakdown['completed'] || 0}}</span><span class="kpi-lbl">Completed</span></div>
          <div class="kpi-box danger"><span class="kpi-val">{{proj.statusBreakdown['on_hold'] || 0}}</span><span class="kpi-lbl">On Hold</span></div>
        </div>
        <div class="card">
          <div class="card-title"><span class="material-icons-outlined">table_chart</span> All Projects</div>
          <table class="tbl">
            <thead><tr><th>Project</th><th>Client</th><th>Start Date</th><th>Status</th></tr></thead>
            <tbody>
              <tr *ngFor="let p of proj.projects">
                <td><strong>{{p.name}}</strong></td>
                <td>{{p.clientName || '—'}}</td>
                <td>{{p.startDate | date:'dd MMM yyyy'}}</td>
                <td>
                  <span class="chip"
                    [class.chip-success]="p.status === 'active'"
                    [class.chip-info]="p.status === 'completed'"
                    [class.chip-warn]="p.status === 'on_hold'">
                    {{p.status | titlecase}}
                  </span>
                </td>
              </tr>
              <tr *ngIf="proj.projects.length === 0"><td colspan="4" class="empty">No projects found.</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Sales Report -->
      <div *ngIf="activeTab === 'sales' && sales && !loading">
        <div class="g4 mb-4">
          <div class="kpi-box"><span class="kpi-val">{{sales.total}}</span><span class="kpi-lbl">Total Leads</span></div>
          <div class="kpi-box success">
            <span class="kpi-val">₹{{((sales.totalValue || 0) / 100000).toFixed(1)}}L</span>
            <span class="kpi-lbl">Pipeline Value</span>
          </div>
          <div class="kpi-box info">
            <span class="kpi-val">{{sales.stageBreakdown['Closed Won'] || 0}}</span>
            <span class="kpi-lbl">Won</span>
          </div>
          <div class="kpi-box danger">
            <span class="kpi-val">{{sales.stageBreakdown['Closed Lost'] || 0}}</span>
            <span class="kpi-lbl">Lost</span>
          </div>
        </div>
        <div class="card">
          <div class="card-title"><span class="material-icons-outlined">leaderboard</span> Lead Pipeline</div>
          <table class="tbl">
            <thead><tr><th>Lead</th><th>Stage</th><th>Value</th><th>Probability</th></tr></thead>
            <tbody>
              <tr *ngFor="let l of sales.leads">
                <td><strong>{{l.companyName || l.title || '—'}}</strong></td>
                <td>{{l.stage}}</td>
                <td>₹{{(((l.estimatedValue || l.value) || 0) / 100000).toFixed(2)}}L</td>
                <td>{{l.probability || 0}}%</td>
              </tr>
              <tr *ngIf="sales.leads.length === 0"><td colspan="4" class="empty">No leads found.</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page { padding: 24px; }
    .page-header { margin-bottom: 24px; }
    .tab-bar { display: flex; gap: 8px; flex-wrap: wrap; }
    .tab-bar button { display: flex; align-items: center; gap: 6px; padding: 10px 18px; border-radius: 10px; border: 1px solid var(--border); background: var(--surface); color: var(--text2); font-size: 13px; font-weight: 600; cursor: pointer; transition: 0.2s; }
    .tab-bar button.active { background: var(--brand-primary, #2D2580); color: #fff; border-color: var(--brand-primary, #2D2580); }
    .mb-4 { margin-bottom: 1.5rem; }
    .g2 { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
    .g4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
    .kpi-box { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 20px; text-align: center; box-shadow: var(--shadow); }
    .kpi-box.success { border-left: 4px solid var(--success-color, #22c55e); }
    .kpi-box.danger  { border-left: 4px solid var(--danger-color,  #ef4444); }
    .kpi-box.info    { border-left: 4px solid var(--brand-primary, #2D2580); }
    .kpi-val { display: block; font-size: 28px; font-weight: 800; color: var(--brand-primary, #2D2580); }
    .kpi-lbl { font-size: 11px; text-transform: uppercase; color: var(--text3); font-weight: 700; }
    .card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 20px; box-shadow: var(--shadow); margin-bottom: 20px; }
    .card-title { font-size: 14px; font-weight: 700; color: var(--text); margin-bottom: 16px; display: flex; align-items: center; gap: 8px; }
    .tbl { width: 100%; border-collapse: collapse; font-size: 13px; }
    .tbl th { background: var(--surface2); padding: 10px 12px; text-align: left; font-weight: 700; color: var(--text2); font-size: 11px; text-transform: uppercase; }
    .tbl td { padding: 12px; border-bottom: 1px solid var(--border); }
    .chip { padding: 2px 10px; border-radius: 12px; font-size: 11px; font-weight: 700; }
    .chip-success { background: var(--success-bg, #e8faf0); color: var(--success-color, #22c55e); }
    .chip-info    { background: var(--it-bg,      #e8f0fe); color: var(--it-color,      #1E5FA8); }
    .chip-warn    { background: var(--warn-bg,    #fff7ed); color: var(--warn-color,    #f59e0b); }
    .chip-danger  { background: var(--danger-bg,  #fef2f2); color: var(--danger-color,  #ef4444); }
    .empty { text-align: center; color: var(--text3); padding: 20px; }
    .loading { text-align: center; padding: 40px; color: var(--text3); display: flex; align-items: center; justify-content: center; gap: 8px; }
    .empty-state { text-align: center; padding: 48px 24px; color: var(--text3); display: flex; flex-direction: column; align-items: center; gap: 12px; }
    .empty-state .material-icons-outlined { font-size: 40px; color: var(--danger-color, #ef4444); }
    .empty-state p { font-size: 14px; margin: 0; }
    .btn-enterprise { display: inline-flex; align-items: center; gap: 6px; padding: 10px 20px; border-radius: 10px; background: var(--brand-primary, #2D2580); color: #fff; border: none; font-weight: 700; cursor: pointer; font-size: 13px; }
    .spin { animation: spin 1s linear infinite; }
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
  `]
})
export class ReportsComponent implements OnInit {
  activeTab: 'employee' | 'project' | 'sales' = 'employee';
  emp: EmployeeReport | null = null;
  proj: ProjectReport | null = null;
  sales: SalesReport | null = null;
  loading = false;
  error: string | null = null;

  constructor(private api: ApiService, private http: HttpClient) {}

  ngOnInit(): void { this.switchTab('employee'); }

  switchTab(tab: 'employee' | 'project' | 'sales'): void {
    this.activeTab = tab;
    this.loadReport(tab);
  }

  loadReport(tab: string): void {
    this.loading = true;
    this.error = null;
    this.api.get<{ report: any }>(`/reports/${tab}`).subscribe({
      next: r => {
        if (tab === 'employee') this.emp  = r.report;
        if (tab === 'project')  this.proj = r.report;
        if (tab === 'sales')    this.sales = r.report;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.error = 'Failed to load report. Please try again.';
      }
    });
  }

  /** Download the active report as CSV (authenticated blob → browser download). */
  downloadCsv(): void {
    const month = new Date().toISOString().slice(0, 7);
    const url = `${environment.apiUrl}/reports/${this.activeTab}/export?format=csv&month=${month}`;
    this.http.get(url, { responseType: 'blob' }).subscribe({
      next: (blob) => {
        const link = document.createElement('a');
        link.href = window.URL.createObjectURL(blob);
        link.download = `${this.activeTab}-report-${month}.csv`;
        link.click();
        window.URL.revokeObjectURL(link.href);
      },
      error: () => { this.error = 'Download failed. Please try again.'; }
    });
  }
}
