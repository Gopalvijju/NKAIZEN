/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { ApiService } from '@core/services/api.service';
import { SharedModule } from '@shared/shared.module';

@Component({
  selector: 'nk-bi-dashboard',
  standalone: true,
  imports: [SharedModule],
  template: `
    <div style="padding:24px;background:#f8fafc;min-height:100%">
      <div class="page-header">
        <div>
          <h1 class="page-title">Business Intelligence</h1>
          <p class="page-subtitle">Workforce, cost & attrition analytics</p>
        </div>
      </div>

      <!-- KPI cards -->
      <div class="kpi-grid" *ngIf="overview">
        <div class="kpi"><div class="kpi-val">{{overview.totalEmployees}}</div><div class="kpi-lbl">Total Employees</div></div>
        <div class="kpi"><div class="kpi-val" style="color:#16a34a">{{overview.activeEmployees}}</div><div class="kpi-lbl">Active</div></div>
        <div class="kpi"><div class="kpi-val" style="color:#d97706">{{overview.onNotice}}</div><div class="kpi-lbl">On Notice</div></div>
        <div class="kpi"><div class="kpi-val">{{overview.sites}}</div><div class="kpi-lbl">Sites</div></div>
        <div class="kpi"><div class="kpi-val" style="color:#dc2626">{{overview.attritionRiskCount}}</div><div class="kpi-lbl">At Attrition Risk</div></div>
        <div class="kpi"><div class="kpi-val">{{overview.attritionRatePct}}%</div><div class="kpi-lbl">Attrition Risk Rate</div></div>
      </div>

      <div class="two-col">
        <!-- Workforce trend (bar chart via CSS) -->
        <div class="card pad">
          <div class="card-h">📈 Workforce Trend (Headcount)</div>
          <div class="bars">
            <div class="bar-col" *ngFor="let t of trend">
              <div class="bar" [style.height.%]="barHeight(t.headcount)" [title]="t.headcount + ' employees'"></div>
              <div class="bar-num">{{t.headcount}}</div>
              <div class="bar-lbl">{{t.month}}</div>
            </div>
            <div class="empty-cell" *ngIf="trend.length === 0">No trend data yet.</div>
          </div>
        </div>

        <!-- Cost analysis -->
        <div class="card pad">
          <div class="card-h">💰 Payroll Cost by Sector ({{costMonth}})</div>
          <table class="data-table" *ngIf="cost">
            <thead><tr><th>Sector</th><th style="text-align:right">Cost</th><th style="text-align:right">Share</th></tr></thead>
            <tbody>
              <tr *ngFor="let s of cost.bySector">
                <td>{{s.sector}}</td>
                <td style="text-align:right">₹{{s.cost | number}}</td>
                <td style="text-align:right">{{costShare(s.cost)}}%</td>
              </tr>
              <tr><td class="bold">Total Gross</td><td style="text-align:right" class="bold">₹{{cost.totalGross | number}}</td><td></td></tr>
              <tr *ngIf="cost.bySector.length === 0"><td colspan="3" class="empty-cell">No payroll cost data for this month.</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .kpi-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 14px; margin-top: 16px; }
    .kpi { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px 18px; box-shadow: 0 1px 3px rgba(0,0,0,0.05); }
    .kpi-val { font-size: 24px; font-weight: 800; color: #0f172a; }
    .kpi-lbl { font-size: 11px; color: #64748b; margin-top: 4px; }
    .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 16px; }
    .pad { padding: 20px; }
    .card-h { font-size: 14px; font-weight: 700; color: #0f172a; margin-bottom: 16px; }
    .bars { display: flex; align-items: flex-end; gap: 16px; height: 200px; padding: 0 8px; }
    .bar-col { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; height: 100%; }
    .bar { width: 60%; min-height: 4px; background: linear-gradient(180deg, #2D2580, #534AB7); border-radius: 6px 6px 0 0; transition: height 0.3s; }
    .bar-num { font-size: 12px; font-weight: 700; color: #0f172a; margin-top: 6px; }
    .bar-lbl { font-size: 10px; color: #64748b; margin-top: 2px; }
    .bold { font-weight: 700; }
    @media (max-width: 1100px) { .kpi-grid { grid-template-columns: repeat(3, 1fr); } .two-col { grid-template-columns: 1fr; } }
  `]
})
export class BiDashboardComponent implements OnInit {
  overview: any = null;
  trend: any[] = [];
  cost: any = null;
  costMonth = new Date().toISOString().slice(0, 7);

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.api.get<any>('/analytics/overview').subscribe({ next: r => this.overview = r.overview, error: () => {} });
    this.api.get<any>('/analytics/workforce-trends?months=6').subscribe({ next: r => this.trend = r.trend || [], error: () => {} });
    this.api.get<any>(`/analytics/cost-analysis?month=${this.costMonth}`).subscribe({ next: r => this.cost = r.analysis, error: () => {} });
  }

  barHeight(v: number): number {
    const max = Math.max(...this.trend.map(t => t.headcount), 1);
    return Math.round((v / max) * 100);
  }

  costShare(v: number): number {
    if (!this.cost?.totalGross) return 0;
    return Math.round((v / this.cost.totalGross) * 100);
  }
}
