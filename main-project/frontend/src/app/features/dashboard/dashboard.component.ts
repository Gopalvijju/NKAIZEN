/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { DashboardService, ExecutiveDashboard } from '@core/services/dashboard.service';
import { AuthService } from '@core/services/auth.service';
import { AnalyticsService } from '@core/services/analytics.service';
import { VehicleService } from '@core/services/vehicle.service';
import { Router } from '@angular/router';
import { SharedModule } from '@shared/shared.module';

@Component({
  selector: 'nk-dashboard',
  standalone: true,
  imports: [SharedModule],
  template: `
    <div class="page animate-fade-in">
      <header class="dashboard-header">
        <div class="greeting">
          <h2 class="sec-title">Good {{greeting}}, {{authService.currentUser?.name}} 👋</h2>
          <p class="sec-sub">Here's your unified IT + Non-IT operations snapshot.</p>
        </div>
        <div class="header-actions">
          <button class="ai-pill" (click)="goTo('/ai')">✨ Ask AI</button>
        </div>
      </header>

      <!-- Active Alerts -->
      <div class="alerts-section" *ngIf="data?.alerts">
        <div class="alert-item danger" *ngIf="data?.alerts?.overdueFilings">
          <span class="alert-icon">🚨</span>
          <div class="alert-text">
            <strong>SLA Breach / Compliance Alert</strong>
            {{data?.alerts?.overdueFilings}} filing(s) past due date. Immediate action required.
          </div>
        </div>
        <div class="alert-item warn" *ngIf="data?.alerts?.expiringContracts">
          <span class="alert-icon">⚠️</span>
          <div class="alert-text">
            <strong>Contracts Expiring Soon</strong>
            {{data?.alerts?.expiringContracts}} contract(s) expiring within 60 days.
          </div>
        </div>
        <!-- Predictive Attrition Alert -->
        <div class="alert-item risk" *ngIf="$any(highRiskEmployees)?.length">
          <span class="alert-icon">🧠</span>
          <div class="alert-text">
            <strong>Predictive Attrition Risk</strong>
            {{highRiskEmployees.length}} employees flagged with high attrition risk. View details in Risk Monitor.
          </div>
        </div>
      </div>

      <!-- Important Reminders Section (Role-based) -->
      <div class="reminders-section card mb-4" *ngIf="roleReminders.length > 0">
        <div class="card-title">
          <span class="material-icons-outlined text-brand">notifications_active</span>
          Important Reminders
        </div>
        <div class="reminders-list">
          <div class="reminder-card" *ngFor="let item of roleReminders" [class]="item.status">
            <span class="material-icons-outlined">{{item.icon}}</span>
            <div class="card-content">
              <h3>{{item.title}}</h3>
              <p>{{item.description}}</p>
            </div>
            <span class="badge" *ngIf="item.badge">{{item.badge}}</span>
          </div>
        </div>
      </div>

      <!-- KPI Row 1 -->
      <div class="g4 mb-4">
        <nk-kpi-card label="Total Employees" [value]="data?.workforce?.total || 0" delta="Active" [deltaUp]="true" icon="👥" [progress]="78" (click)="goTo('/hr/employees')" class="clickable"></nk-kpi-card>
        <nk-kpi-card label="MTD Revenue" [value]="'₹' + ((data?.finance?.mtdInvoiced || 0) / 100000).toFixed(1) + 'L'" delta="↑ 6.8% vs LM" [deltaUp]="true" icon="💰" [progress]="65" (click)="goTo('/finance')" class="clickable"></nk-kpi-card>
        <nk-kpi-card label="Outstanding" [value]="'₹' + ((data?.finance?.outstanding || 0) / 100000).toFixed(1) + 'L'" delta="↑ 18L overdue 60d" [deltaUp]="false" icon="⏳" [progress]="32" variant="warn" (click)="goTo('/finance')" class="clickable"></nk-kpi-card>
        <nk-kpi-card label="Active Sites" [value]="data?.sites?.active || 0" delta="↑ 3 new onboarded" [deltaUp]="true" icon="📍" [progress]="88" (click)="goTo('/operations/sites')" class="clickable"></nk-kpi-card>
      </div>

      <!-- KPI Row 2 -->
      <div class="g4 mb-4">
        <nk-kpi-card label="IT Projects" [value]="12" delta="3 at risk" [deltaUp]="false" icon="💻" [progress]="75" (click)="goTo('/operations/it')" class="clickable"></nk-kpi-card>
        <nk-kpi-card label="Open Tickets" [value]="67" delta="4 P1 unresolved" [deltaUp]="false" icon="🎫" [progress]="42" variant="danger" (click)="goTo('/operations/it')" class="clickable"></nk-kpi-card>
        <nk-kpi-card label="CRM Pipeline" [value]="'₹' + ((data?.pipeline?.mtdWonValue || 0) / 100000).toFixed(1) + 'L'" [delta]="data?.pipeline?.activeDeals + ' active deals'" [deltaUp]="true" icon="🔁" [progress]="58" (click)="goTo('/crm/pipeline')" class="clickable"></nk-kpi-card>
        <nk-kpi-card label="Attendance Today" [value]="data?.attendance?.rate + '%'" [delta]="data?.attendance?.absent + ' absent'" [deltaUp]="(data?.attendance?.rate || 0) > 90" icon="✅" [progress]="data?.attendance?.rate || 0" (click)="goTo('/hr/attendance')" class="clickable"></nk-kpi-card>
      </div>

      <div class="g2">
        <!-- Division Split -->
        <div class="card">
          <div class="card-title"><span class="material-icons-outlined">bar_chart</span> Workforce by Division</div>
          <div class="card-sub">Total {{data?.workforce?.total || 0}} employees · Multi-sector deployment</div>
          <div class="table-responsive">
            <table class="tbl">
              <thead>
                <tr><th>Division</th><th>Employees</th><th>Sites</th><th>Status</th></tr>
              </thead>
              <tbody>
                <tr><td><span class="chip chip-it">IT & Tech</span></td><td>{{data?.workforce?.byDivision?.['IT'] || 0}}</td><td>8</td><td><span class="dot dot-green"></span> Healthy</td></tr>
                <tr><td><span class="chip chip-sec">Security</span></td><td>{{data?.workforce?.byDivision?.['Security'] || 0}}</td><td>24</td><td><span class="dot dot-orange"></span> 1 SLA issue</td></tr>
                <tr><td><span class="chip chip-nonit">Facility</span></td><td>{{data?.workforce?.byDivision?.['Facility'] || 0}}</td><td>12</td><td><span class="dot dot-green"></span> Healthy</td></tr>
                <tr><td><span class="chip chip-warn">Transport</span></td><td>{{data?.workforce?.byDivision?.['Transport'] || 0}}</td><td>4</td><td><span class="dot dot-green"></span> Healthy</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- CRM Pipeline Summary -->
        <div class="card">
          <div class="card-title"><span class="material-icons-outlined">sync</span> CRM Pipeline (Combined)</div>
          <div class="card-sub">IT + Non-IT active deals · Weighted ₹{{((data?.pipeline?.mtdWonValue || 0) / 100000).toFixed(1)}}L</div>
          <nk-pipeline [activeStage]="2"></nk-pipeline>
          <div class="funnel-rows mt-3">
             <div class="funnel-row">
               <span class="funnel-label">IT Services</span>
               <div class="funnel-bar-wrap"><div class="funnel-bar-fill it" style="width: 60%">₹1.04Cr</div></div>
               <span class="funnel-count">12</span>
             </div>
             <div class="funnel-row">
               <span class="funnel-label">Security</span>
               <div class="funnel-bar-wrap"><div class="funnel-bar-fill sec" style="width: 32%">₹52L</div></div>
               <span class="funnel-count">8</span>
             </div>
          </div>
        </div>
      </div>

      <div class="g2 mt-4">
        <!-- Predictive Risk Monitor -->
        <div class="card">
          <div class="card-title"><span class="material-icons-outlined">psychology</span> Predictive Risk Monitor</div>
          <div class="card-sub">AI-powered attrition risk based on attendance & tenure</div>
          <div class="table-responsive">
            <table class="tbl">
              <thead>
                <tr><th>Employee</th><th>Risk Score</th><th>Level</th><th>Primary Factor</th></tr>
              </thead>
              <tbody>
                <tr *ngFor="let risk of highRiskEmployees | slice:0:3">
                  <td>{{risk.name}}</td>
                  <td>
                    <div class="risk-bar-wrap">
                      <div class="risk-bar-fill" [style.width.%]="risk.riskScore" [class.bg-critical]="risk.level === 'Critical'"></div>
                    </div>
                  </td>
                  <td><span class="chip" [class.chip-danger]="risk.level === 'High' || risk.level === 'Critical'" [class.chip-warn]="risk.level === 'Medium'">{{risk.level}}</span></td>
                  <td class="text-xs">{{risk.factors[0]}}</td>
                </tr>
                <tr *ngIf="!$any(highRiskEmployees)?.length">
                  <td colspan="4" class="text-center text-muted">No high risk employees detected</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Fleet Health -->
        <div class="card">
          <div class="card-title"><span class="material-icons-outlined">local_shipping</span> Fleet Health & Efficiency</div>
          <div class="card-sub">Active vehicle status and average fuel efficiency</div>
          <div class="g2 mt-2">
            <div class="mini-stat">
              <span class="mini-val">{{fleetStats.activeCount}} / {{fleetStats.total}}</span>
              <span class="mini-label">Vehicles Active</span>
            </div>
            <div class="mini-stat">
              <span class="mini-val">12.4</span>
              <span class="mini-label">Avg Kmpl</span>
            </div>
          </div>
          <div class="fleet-list mt-3">
             <div class="fleet-item" *ngFor="let v of vehicles | slice:0:3">
               <div class="v-info">
                 <strong>{{v.regNo}}</strong>
                 <span>{{v.model}}</span>
               </div>
               <span class="chip chip-it" *ngIf="v.status === 'Available'">Available</span>
               <span class="chip chip-warn" *ngIf="v.status === 'On Trip'">On Trip</span>
             </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page { padding: 24px; }
    .dashboard-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 10px; }
    
    .ai-pill {
      display: flex; align-items: center; gap: 6px; padding: 8px 16px; border-radius: 20px;
      background: var(--brand-gradient); color: #fff; font-size: 13px; font-weight: 600;
      border: none; cursor: pointer; transition: 0.2s;
      &:hover { transform: scale(1.05); box-shadow: var(--shadow-lg); }
    }

    .alert-item {
      display: flex; align-items: flex-start; gap: 12px; padding: 12px 16px; border-radius: 12px;
      margin-bottom: 8px; border: 1px solid;
      &.danger { background: var(--danger-bg); border-color: var(--danger-border); }
      &.warn { background: var(--warn-bg); border-color: var(--warn-border); }
      .alert-icon { font-size: 20px; }
      .alert-text { font-size: 13px; color: var(--text2); strong { display: block; color: var(--text); } }
    }

    .card {
      background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius);
      padding: 20px; box-shadow: var(--shadow);
    }
    .card-title { font-size: 14px; font-weight: 700; color: var(--text); margin-bottom: 4px; display: flex; align-items: center; gap: 8px; }
    .card-sub { font-size: 12px; color: var(--text3); margin-bottom: 16px; }

    .tbl { width: 100%; border-collapse: collapse; font-size: 13px; }
    .tbl th { background: var(--surface2); padding: 10px 12px; text-align: left; font-weight: 700; color: var(--text2); font-size: 11px; text-transform: uppercase; }
    .tbl td { padding: 12px; border-bottom: 1px solid var(--border); color: var(--text); }

    .dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; margin-right: 6px; }
    .dot-green { background: #22c55e; }
    .dot-orange { background: #f59e0b; }

    .chip { padding: 2px 8px; border-radius: 10px; font-size: 11px; font-weight: 600; }
    .chip-it { background: var(--it-bg); color: var(--it-color); border: 1px solid var(--it-border); }
    .chip-sec { background: #FAECE7; color: #712B13; border: 1px solid #F0997B; }
    .chip-nonit { background: var(--nonit-bg); color: var(--nonit-color); border: 1px solid var(--nonit-border); }
    .chip-warn { background: var(--warn-bg); color: var(--warn-color); border: 1px solid var(--warn-border); }

    .funnel-row { display: flex; align-items: center; gap: 12px; margin-bottom: 10px; }
    .funnel-label { width: 100px; font-size: 12px; color: var(--text2); }
    .funnel-bar-wrap { flex: 1; height: 24px; background: var(--surface2); border-radius: 4px; overflow: hidden; }
    .funnel-bar-fill { height: 100%; display: flex; align-items: center; padding-left: 10px; color: #fff; font-size: 11px; font-weight: 700; }
    .funnel-bar-fill.it { background: linear-gradient(90deg, #1E5FA8, #534AB7); }
    .funnel-bar-fill.sec { background: linear-gradient(90deg, #712B13, #E05252); }
    .funnel-count { width: 30px; text-align: right; font-size: 13px; font-weight: 700; }

    .mb-4 { margin-bottom: 1.5rem; }
    .mt-3 { margin-top: 1rem; }
    .mt-4 { margin-top: 1.5rem; }
    .clickable { cursor: pointer; transition: 0.2s; &:hover { transform: translateY(-4px); box-shadow: var(--shadow-lg); } }
    
    .alert-item.risk { background: #EEF2FF; border-color: #818CF8; }
    .text-xs { font-size: 11px; }
    .bg-critical { background: var(--danger-color) !important; }
    .chip-danger { background: var(--danger-bg); color: var(--danger-color); border: 1px solid var(--danger-border); }
    
    .risk-bar-wrap { width: 60px; height: 6px; background: var(--surface2); border-radius: 3px; overflow: hidden; }
    .risk-bar-fill { height: 100%; background: var(--brand-mid); }
    
    .mini-stat { background: var(--bg); padding: 12px; border-radius: 8px; text-align: center; }
    .mini-val { display: block; font-size: 18px; font-weight: 800; color: var(--brand-primary); }
    .mini-label { font-size: 10px; text-transform: uppercase; color: var(--text3); font-weight: 700; }
    
    .fleet-item { display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 1px solid var(--border); }
    .v-info { display: flex; flex-direction: column; strong { font-size: 12px; } span { font-size: 10px; color: var(--text3); } }
    
    .reminders-section {
      background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius);
      padding: 20px; box-shadow: var(--shadow);
    }
    .reminders-list {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px; margin-top: 12px;
    }
    .reminder-card {
      display: flex; gap: 12px; padding: 14px; border-radius: 10px;
      background: #f8faff; border-left: 4px solid #534AB7;
      transition: transform 0.2s; align-items: center;
    }
    .reminder-card:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
    .reminder-card .material-icons-outlined { color: #534AB7; font-size: 20px; }
    .reminder-card.critical { border-left-color: #e05252; background: #fff5f5; }
    .reminder-card.critical .material-icons-outlined { color: #e05252; }
    .reminder-card.warning { border-left-color: #f5a623; background: #fffaf2; }
    .reminder-card.warning .material-icons-outlined { color: #f5a623; }
    .reminder-card.info { border-left-color: #2b6cb0; background: #ebf8ff; }
    .reminder-card.info .material-icons-outlined { color: #2b6cb0; }
    
    .card-content h3 { font-size: 13px; font-weight: 700; color: #1a1d2e; margin: 0 0 4px; }
    .card-content p { font-size: 11px; color: #4a4f6a; margin: 0; }
    .badge { font-size: 9px; font-weight: 700; padding: 2px 6px; border-radius: 4px; text-transform: uppercase; margin-left: auto; align-self: center; }
    .critical .badge { background: #e05252; color: #fff; }
    .warning .badge { background: #f5a623; color: #fff; }
    .info .badge { background: #2b6cb0; color: #fff; }
    .text-brand { color: #2D2580; }
  `]
})
export class DashboardComponent implements OnInit {
  data: ExecutiveDashboard | null = null;
  highRiskEmployees: any[] = [];
  fleetStats: any = {};
  vehicles: any[] = [];

  constructor(
    private dashboardService: DashboardService, 
    private analyticsService: AnalyticsService,
    private vehicleService: VehicleService,
    public authService: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    this.dashboardService.getExecutiveDashboard().subscribe(d => this.data = d);
    
    this.analyticsService.getAttritionRisk().subscribe(r => {
      this.highRiskEmployees = r.data;
    });

    this.vehicleService.getVehicles().subscribe(v => {
      this.vehicles = v.vehicles;
      this.fleetStats = {
        total: v.vehicles.length,
        activeCount: v.vehicles.filter((x: any) => x.status === 'Available').length
      };
    });
  }

  goTo(path: string) {
    this.router.navigate([path]);
  }

  get greeting(): string {
    const hour = new Date().getHours();
    return hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';
  }

  get roleReminders() {
    const role = this.authService.currentUser?.role;
    if (!role) return [];
    
    if (['super_admin', 'master', 'admin'].includes(role)) {
      return [
        { title: 'PF/ESI Monthly Filing', description: 'Due in 2 days (15th of the month)', status: 'critical', icon: 'event_busy', badge: 'Critical' },
        { title: 'GST Return (GSTR-3B)', description: 'Prepare data for filing by 20th', status: 'warning', icon: 'receipt_long', badge: 'Warning' },
        { title: 'Birthdays Today', description: 'Rahul S., Anita K. (2 Employees)', status: 'info', icon: 'cake', badge: 'Info' },
        { title: 'Work Anniversaries', description: 'Suresh M. (5 Years), Priya V. (2 Years)', status: 'info', icon: 'celebration', badge: 'Info' },
        { title: 'Pending Site Deployments', description: '3 Sites requiring manpower allocation', status: 'critical', icon: 'assignment_late', badge: 'Critical' },
        { title: 'Low IT Asset Inventory', description: 'Laptops & Keyboards below threshold', status: 'warning', icon: 'inventory_2', badge: 'Warning' },
        { title: 'Unpaid Invoices', description: '₹4.2L Overdue from 3 Clients', status: 'warning', icon: 'payments', badge: 'Warning' }
      ];
    } else if (role === 'sales_mgr') {
      return [
        { title: 'CRM Leads Follow Up', description: 'Follow up on Global Tech and City Hospital deals', status: 'warning', icon: 'add_business', badge: 'Warning' },
        { title: 'Pending Contracts Signatures', description: '2 contracts pending client signature', status: 'critical', icon: 'history_edu', badge: 'Critical' },
        { title: 'Location Tracking Audit', description: 'Verify field visit logs for location compliance', status: 'info', icon: 'my_location', badge: 'Info' },
        { title: 'HR Requisitions', description: 'Raise requirement to HR for 3 Site Supervisors', status: 'info', icon: 'groups', badge: 'Info' }
      ];
    } else if (role === 'hr_mgr') {
      return [
        { title: 'Birthdays Today', description: 'Rahul S., Anita K. (2 Employees)', status: 'info', icon: 'cake', badge: 'Info' },
        { title: 'Work Anniversaries', description: 'Suresh M. (5 Years), Priya V. (2 Years)', status: 'info', icon: 'celebration', badge: 'Info' },
        { title: 'Onboarding Submission Verify', description: 'Verify documents for 2 new candidates in onboarding pipeline', status: 'critical', icon: 'how_to_reg', badge: 'Critical' },
        { title: 'Helpline Queries', description: '3 pending employee support requests require resolution', status: 'warning', icon: 'support_agent', badge: 'Warning' },
        { title: 'Payroll Validation', description: 'Ensure attendance registers are validated for May payout', status: 'warning', icon: 'payments', badge: 'Warning' }
      ];
    } else if (role === 'employee') {
      return [
        { title: 'Daily Attendance check-in', description: 'Clock-in/out required based on project-tagged location via face scan', status: 'critical', icon: 'place', badge: 'Required' },
        { title: 'My Shifts / Roster', description: 'Upcoming shift scheduled at Mumbai site tomorrow at 9:00 AM', status: 'info', icon: 'schedule', badge: 'Info' },
        { title: 'Payslip Available', description: 'Your payslip for May 2026 is ready for download', status: 'info', icon: 'receipt_long', badge: 'New' },
        { title: 'Loan Request Status', description: 'Your loan application LR-1088 is currently under review by Admin', status: 'warning', icon: 'account_balance_wallet', badge: 'Pending' }
      ];
    }
    
    return [];
  }
}
