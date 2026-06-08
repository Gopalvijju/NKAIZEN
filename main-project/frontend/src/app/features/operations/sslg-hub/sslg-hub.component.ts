/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { SharedModule } from '@shared/shared.module';
import { ApiService } from '@core/services/api.service';
import { CrmService } from '@core/services/crm.service';
import moment from 'moment';

@Component({
  selector: 'nk-sslg-hub',
  standalone: true,
  imports: [SharedModule],
  template: `
    <div class="sslg-container animate-fade-in">
      <header class="page-header">
        <div class="header-main">
          <h1>SSLG Hub</h1>
          <p>Smart Service Level Governance · CRM & ERP Synergy</p>
        </div>
        <div class="header-actions">
          <select [(ngModel)]="selectedContractId" (change)="loadMetrics()" class="contract-select">
            <option *ngFor="let c of contracts" [value]="c._id">{{c.clientName}} - {{c.contractNumber}}</option>
          </select>
        </div>
      </header>

      <div class="metrics-grid" *ngIf="latestLog">
        <!-- Peace of Mind Meter -->
        <div class="card pom-card" [class.low]="latestLog.peaceOfMindScore < 80" [class.mid]="latestLog.peaceOfMindScore >= 80 && latestLog.peaceOfMindScore < 95">
          <div class="meter-header">
            <h3>Peace of Mind Score</h3>
            <span class="info-icon">i</span>
          </div>
          <div class="meter-body">
            <div class="score-value">{{latestLog.peaceOfMindScore}}%</div>
            <div class="score-label">{{getScoreLabel(latestLog.peaceOfMindScore)}}</div>
            <div class="score-progress">
              <div class="fill" [style.width.%]="latestLog.peaceOfMindScore"></div>
            </div>
          </div>
          <div class="meter-footer">
            <span>Live Sync with ERP Attendance</span>
          </div>
        </div>

        <!-- Deployment Status -->
        <div class="card stat-card">
          <h3>Workforce Deployment</h3>
          <div class="deployment-stats">
            <div class="stat">
              <span class="label">Sanctioned</span>
              <span class="val">{{latestLog.sanctionedStrength}}</span>
            </div>
            <div class="stat">
              <span class="label">Actual Deployed</span>
              <span class="val">{{latestLog.actualDeployment}}</span>
            </div>
          </div>
          <div class="attendance-bar">
            <div class="fill" [style.width.%]="latestLog.attendanceRate"></div>
            <span class="rate">{{latestLog.attendanceRate | number:'1.1-1'}}%</span>
          </div>
        </div>

        <!-- Revenue Assurance -->
        <div class="card stat-card">
          <h3>Revenue Assurance</h3>
          <div class="credit-status" *ngIf="credits">
            <div class="label">Predicted Service Credit (MTD)</div>
            <div class="val text-danger" *ngIf="credits.creditPercent > 0">-{{credits.creditPercent}}%</div>
            <div class="val text-success" *ngIf="credits.creditPercent === 0">0% (Full Billing)</div>
          </div>
          <p class="subtext">Automatically adjusted based on SLA compliance.</p>
        </div>
      </div>

      <div class="content-row mt-4">
        <!-- Breach Log -->
        <div class="card flex-2">
          <div class="card-header">
            <h3>Live SLA Breach Log</h3>
          </div>
          <div class="table-container">
            <table class="premium-table">
              <thead>
                <tr>
                  <th>Parameter</th>
                  <th>Target</th>
                  <th>Actual</th>
                  <th>Severity</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let b of latestLog?.breaches">
                  <td><strong>{{b.parameter}}</strong></td>
                  <td>{{b.expected}}</td>
                  <td>{{b.actual}}</td>
                  <td><span class="badge" [class]="b.severity">{{b.severity | uppercase}}</span></td>
                  <td>{{b.status | titlecase}}</td>
                </tr>
                <tr *ngIf="!latestLog?.breaches?.length">
                  <td colspan="5" class="empty-state">No active breaches. Operations healthy.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Historical Trend -->
        <div class="card flex-1">
          <div class="card-header">
            <h3>Compliance Trend (30D)</h3>
          </div>
          <div class="chart-area">
             <!-- Simplified CSS chart for trend -->
             <div class="trend-lines">
               <div class="trend-point" *ngFor="let h of history" [style.height.%]="h.peaceOfMindScore" [title]="h.date | date"></div>
             </div>
             <div class="chart-labels">
               <span>30 days ago</span>
               <span>Today</span>
             </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .sslg-container { padding: 30px; background: #f8fafc; min-height: 100vh; }
    .card { background: #fff; border-radius: 16px; border: 1px solid #e2e8f0; padding: 24px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); }
    .metrics-grid { display: grid; grid-template-columns: 1.5fr 1fr 1fr; gap: 24px; margin-top: 24px; }
    
    .pom-card { background: linear-gradient(135deg, #2D2580, #534AB7); color: #fff; }
    .pom-card.low { background: linear-gradient(135deg, #8b1a1a, #e05252); }
    .pom-card.mid { background: linear-gradient(135deg, #7a4500, #f5a623); }
    
    .meter-header { display: flex; justify-content: space-between; margin-bottom: 20px; }
    .score-value { font-size: 48px; font-weight: 800; line-height: 1; }
    .score-label { font-size: 14px; opacity: 0.9; margin-top: 4px; text-transform: uppercase; letter-spacing: 1px; }
    .score-progress { height: 8px; background: rgba(255,255,255,0.2); border-radius: 4px; margin: 20px 0; overflow: hidden; }
    .score-progress .fill { height: 100%; background: #fff; border-radius: 4px; transition: 1s ease-out; }
    
    .stat-card h3 { font-size: 14px; color: #64748b; text-transform: uppercase; margin-bottom: 20px; }
    .deployment-stats { display: flex; gap: 30px; margin-bottom: 20px; }
    .stat .label { display: block; font-size: 12px; color: #64748b; }
    .stat .val { font-size: 24px; font-weight: 700; color: #1e293b; }
    .attendance-bar { height: 30px; background: #f1f5f9; border-radius: 6px; position: relative; overflow: hidden; }
    .attendance-bar .fill { height: 100%; background: #10b981; transition: 1s; }
    .attendance-bar .rate { position: absolute; right: 10px; top: 50%; transform: translateY(-50%); font-size: 12px; font-weight: 700; color: #1e293b; }
    
    .credit-status { margin-bottom: 12px; }
    .credit-status .val { font-size: 32px; font-weight: 800; }
    .text-danger { color: #ef4444; }
    .text-success { color: #10b981; }
    
    .content-row { display: flex; gap: 24px; }
    .flex-2 { flex: 2; }
    .flex-1 { flex: 1; }
    
    .badge { padding: 4px 8px; border-radius: 4px; font-size: 10px; font-weight: 700; }
    .badge.critical { background: #fee2e2; color: #991b1b; }
    .badge.medium { background: #fef9c3; color: #854d0e; }
    
    .trend-lines { height: 150px; display: flex; align-items: flex-end; gap: 4px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
    .trend-point { flex: 1; background: #534AB7; border-radius: 2px 2px 0 0; opacity: 0.6; transition: 0.3s; }
    .trend-point:hover { opacity: 1; transform: scaleY(1.05); }
    .chart-labels { display: flex; justify-content: space-between; font-size: 10px; color: #64748b; margin-top: 8px; }
    
    .contract-select { padding: 10px; border-radius: 8px; border: 1px solid #e2e8f0; font-size: 14px; background: #fff; }
    .premium-table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    .premium-table th { text-align: left; padding: 12px; font-size: 11px; color: #64748b; text-transform: uppercase; border-bottom: 1px solid #e2e8f0; }
    .premium-table td { padding: 12px; font-size: 13px; border-bottom: 1px solid #f1f5f9; }
    
    .mt-4 { margin-top: 2rem; }
    .animate-fade-in { animation: fadeIn 0.5s ease-out; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
  `]
})
export class SSLGHubComponent implements OnInit {
  contracts: any[] = [];
  selectedContractId: string = '';
  latestLog: any = null;
  history: any[] = [];
  credits: any = null;

  constructor(private api: ApiService, private crmService: CrmService) {}

  ngOnInit() {
    this.loadContracts();
  }

  loadContracts() {
    this.crmService.getContracts({ status: 'active' }).subscribe(res => {
      this.contracts = res.contracts || res || [];
      if (this.contracts.length > 0) {
        this.selectedContractId = this.contracts[0]._id;
        this.loadMetrics();
      }
    });
  }

  loadMetrics() {
    if (!this.selectedContractId) return;

    // Latest Log
    this.api.get<any>(`/sslg/contract/${this.selectedContractId}/latest`).subscribe(res => {
      this.latestLog = res.log;
    });

    // History
    this.api.get<any>(`/sslg/contract/${this.selectedContractId}/history`, { days: 30 }).subscribe(res => {
      this.history = res.history;
    });

    // Credits / SLA Reconciliation
    this.api.get<any>(`/finance/sla-reconciliation`, { siteId: this.selectedContractId, month: moment().format('YYYY-MM') }).subscribe(res => {
      this.credits = {
        creditPercent: parseFloat(res.slaDeductionPercent),
        absenteeism: res.absenteeismRate,
        status: res.status
      };
    });
  }

  getScoreLabel(score: number): string {
    if (score >= 95) return 'Excellent Harmony';
    if (score >= 85) return 'Minor Variance';
    if (score >= 70) return 'Service Alert';
    return 'Critical Breach';
  }
}
