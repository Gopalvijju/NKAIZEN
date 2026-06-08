/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { ApiService } from '@core/services/api.service';
import { SharedModule } from '@shared/shared.module';

@Component({
  selector: 'nk-client-portal',
  standalone: true,
  imports: [SharedModule],
  template: `
    <div class="portal-container animate-fade-in">
      <header class="portal-header">
        <div class="brand-section">
          <div class="n-logo">NK</div>
          <div class="brand-text">
            <h1>Client Compliance Portal</h1>
            <p>Transparency Dashboard · {{orgIdentity.name}}</p>
          </div>
        </div>
        <div class="status-badge" [class.verified]="orgIdentity.status === 'verified'">
          <span class="material-icons">verified</span>
          {{orgIdentity.status | uppercase}} PARTNER
        </div>
      </header>

      <div class="grid-layout">
        <!-- LEFT: Compliance Proofs -->
        <div class="main-column">
          <div class="card">
            <div class="card-header">
              <span class="material-icons-outlined">fact_check</span>
              <h2>Statutory Compliance Filings</h2>
            </div>
            <p class="card-desc">Download digital copies of PF/ESI challans and returns filed for your workforce.</p>
            
            <div class="filing-list">
              <div class="filing-item" *ngFor="let f of recentFilings">
                <div class="filing-info">
                  <span class="f-type">{{f.filingType}}</span>
                  <span class="f-date">Filed on {{f.filedDate | date:'mediumDate'}}</span>
                </div>
                <div class="filing-meta">
                  <span class="f-challan">Challan: {{f.challanNumber || 'TRN-Verified'}}</span>
                  <button class="btn-download" (click)="downloadDoc(f)">
                    <span class="material-icons-outlined">file_download</span>
                    PDF
                  </button>
                </div>
              </div>

              <div class="empty-state" *ngIf="recentFilings.length === 0">
                <span class="material-icons-outlined">cloud_off</span>
                <p>No recent filings found for the current period.</p>
              </div>
            </div>
          </div>

          <div class="card mt-4">
            <div class="card-header">
              <span class="material-icons-outlined">analytics</span>
              <h2>Attendance Transparency Trend</h2>
            </div>
            <div class="chart-container">
               <div class="mock-chart">
                 <div class="bar" *ngFor="let val of siteData.attendanceTrend" [style.height.%]="val">
                   <span class="bar-val">{{val}}%</span>
                 </div>
               </div>
               <div class="chart-labels">
                 <span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span>
               </div>
            </div>
          </div>
        </div>

        <!-- RIGHT: Site Stats -->
        <div class="side-column">
          <div class="stat-card">
            <div class="stat-label">Total Sites</div>
            <div class="stat-value">{{siteData.compliantSites}}</div>
            <div class="stat-footer">✓ Fully Managed</div>
          </div>

          <div class="stat-card gold">
            <div class="stat-label">Active Workforce</div>
            <div class="stat-value">{{siteData.totalStaff}}</div>
            <div class="stat-footer">Personnel on Duty</div>
          </div>

          <div class="card help-card">
            <h3>Need Assistance?</h3>
            <p>Contact your dedicated Account Manager for audit support.</p>
            <div class="am-info">
              <span class="material-icons">account_circle</span>
              <div>
                <strong>Rajesh Kumar</strong>
                <p>rajesh.am&#64;nkaizen.com</p>
              </div>
            </div>
            <button class="btn-block">
              <span class="material-icons-outlined">support_agent</span>
              Open Support Ticket
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .portal-container { padding: 30px; background: #f0f2f5; min-height: 100vh; font-family: 'Inter', sans-serif; }
    
    .portal-header { 
      display: flex; justify-content: space-between; align-items: center; 
      margin-bottom: 30px; background: #fff; padding: 20px 30px; border-radius: 16px;
      box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);
    }
    .brand-section { display: flex; align-items: center; gap: 15px; }
    .n-logo { 
      width: 48px; height: 48px; background: #000; color: #fbbf24; 
      display: flex; align-items: center; justify-content: center; 
      font-weight: 900; border-radius: 12px; font-size: 20px;
    }
    .brand-text h1 { margin: 0; font-size: 22px; font-weight: 800; color: #111827; }
    .brand-text p { margin: 2px 0 0; color: #6b7280; font-size: 13px; }

    .status-badge { 
      display: flex; align-items: center; gap: 8px; padding: 8px 16px; 
      background: #f3f4f6; border-radius: 20px; font-size: 11px; font-weight: 800; color: #4b5563;
      &.verified { background: #ecfdf5; color: #059669; }
      .material-icons { font-size: 16px; }
    }

    .grid-layout { display: grid; grid-template-columns: 1fr 320px; gap: 24px; }
    
    .card { background: #fff; border-radius: 16px; padding: 24px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
    .card-header { display: flex; align-items: center; gap: 12px; margin-bottom: 8px; }
    .card-header h2 { font-size: 18px; font-weight: 700; color: #111827; margin: 0; }
    .card-header .material-icons-outlined { color: #fbbf24; }
    .card-desc { color: #6b7280; font-size: 13px; margin-bottom: 24px; }

    .filing-list { display: flex; flex-direction: column; gap: 12px; }
    .filing-item { 
      display: flex; justify-content: space-between; align-items: center; 
      padding: 16px; background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 12px;
      transition: 0.2s;
      &:hover { border-color: #fbbf24; background: #fff; }
    }
    .f-type { display: block; font-weight: 700; color: #111827; font-size: 14px; }
    .f-date { font-size: 12px; color: #6b7280; }
    .filing-meta { display: flex; align-items: center; gap: 20px; }
    .f-challan { font-family: 'JetBrains Mono', monospace; font-size: 11px; color: #059669; font-weight: 600; }
    
    .btn-download { 
      background: #000; color: #fff; border: none; padding: 6px 12px; 
      border-radius: 6px; font-size: 11px; font-weight: 700; cursor: pointer;
      display: flex; align-items: center; gap: 4px;
      &:hover { background: #374151; }
    }

    .chart-container { margin-top: 20px; }
    .mock-chart { 
      height: 180px; display: flex; align-items: flex-end; gap: 12px; 
      padding-bottom: 10px; border-bottom: 2px solid #f3f4f6;
    }
    .bar { 
      flex: 1; background: #fbbf24; border-radius: 4px 4px 0 0; position: relative;
      transition: 0.3s;
      &:hover { background: #000; .bar-val { opacity: 1; } }
    }
    .bar-val { 
      position: absolute; top: -25px; left: 50%; transform: translateX(-50%);
      font-size: 10px; font-weight: 800; opacity: 0; transition: 0.2s;
    }
    .chart-labels { display: flex; justify-content: space-between; padding-top: 8px; font-size: 11px; color: #9ca3af; font-weight: 600; }

    .stat-card { 
      background: #fff; padding: 24px; border-radius: 16px; margin-bottom: 16px;
      box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);
      &.gold { background: #fbbf24; color: #000; .stat-label, .stat-footer { color: rgba(0,0,0,0.6); } }
    }
    .stat-label { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: #6b7280; }
    .stat-value { font-size: 36px; font-weight: 800; margin: 8px 0; }
    .stat-footer { font-size: 11px; font-weight: 600; color: #059669; }

    .help-card { 
      h3 { font-size: 15px; font-weight: 700; margin: 0 0 10px; }
      p { font-size: 12px; color: #6b7280; margin-bottom: 16px; }
    }
    .am-info { 
      display: flex; align-items: center; gap: 12px; padding: 12px; 
      background: #f3f4f6; border-radius: 10px; margin-bottom: 20px;
      .material-icons { font-size: 32px; color: #9ca3af; }
      strong { font-size: 13px; display: block; }
      p { margin: 0; font-size: 11px; }
    }
    .btn-block { 
      width: 100%; padding: 12px; background: #fff; border: 2px solid #000; 
      border-radius: 10px; font-weight: 800; font-size: 13px; cursor: pointer;
      display: flex; align-items: center; justify-content: center; gap: 8px;
      &:hover { background: #000; color: #fff; }
    }

    .mt-4 { margin-top: 24px; }
    .empty-state { padding: 40px 0; text-align: center; color: #9ca3af; .material-icons-outlined { font-size: 48px; margin-bottom: 10px; } }
    .animate-fade-in { animation: fadeIn 0.5s ease-out; }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
  `]
})
export class ClientCompliancePortalComponent implements OnInit {
  orgIdentity = { name: '...', status: '...' };
  recentFilings: any[] = [];
  siteData: any = { attendanceTrend: [], totalStaff: 0, compliantSites: 0 };

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.loadPortalData();
  }

  loadPortalData() {
    this.api.get<any>('/compliance/portal/dashboard').subscribe({
      next: (res) => {
        this.orgIdentity = res.orgIdentity;
        this.recentFilings = res.recentFilings;
        this.siteData = res.siteData;
      },
      error: (err) => console.error('Portal error:', err)
    });
  }

  downloadDoc(filing: any) {
    alert(`Downloading compliance proof for ${filing.filingType}...`);
    // Logic for downloading would go here
  }
}
