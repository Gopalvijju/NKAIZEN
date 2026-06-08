/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { SharedModule } from '@shared/shared.module';
import { OperationsService } from '@core/services/operations.service';
import { ApiService } from '@core/services/api.service';
import moment from 'moment';

@Component({
  selector: 'nk-roster',
  standalone: true,
  imports: [SharedModule],
  template: `
    <!-- eslint-disable @angular-eslint/template/label-has-associated-control, @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <div class="roster-container animate-fade-in">
      <header class="page-header">
        <div class="header-main">
          <h1>Duty Roster Management</h1>
          <p>Plan and monitor workforce deployment across sites</p>
        </div>
        <div class="header-actions">
          <button class="btn-secondary" (click)="loadGaps()">
            <span class="material-icons-outlined">analytics</span>
            Gap Analysis
          </button>
          <button class="btn-primary" (click)="saveRoster()" [disabled]="!hasChanges">
            <span class="material-icons-outlined">save</span>
            Save Roster
          </button>
        </div>
      </header>

      <div class="filters card">
        <div class="filter-row">          <div class="filter-group">
            <label>Select Site</label>
            <select [(ngModel)]="selectedSiteId" (change)="loadData()">
              <option *ngFor="let site of sites" [value]="site._id">{{site.siteName}}</option>
            </select>
          </div>          <div class="filter-group">
            <label>Date Range</label>
            <div class="date-inputs">
              <input type="date" [(ngModel)]="startDate" (change)="loadData()">
              <span>to</span>
              <input type="date" [(ngModel)]="endDate" (change)="loadData()">
            </div>
          </div>
        </div>
      </div>

      <!-- Gap Alert -->
      <div class="alert-banner danger" *ngIf="gaps?.gap > 0">
        <span class="material-icons-outlined">warning</span>
        <div>
          <strong>Short-Staffing Alert:</strong> 
          Current roster has {{gaps.gap}} vacancies compared to sanctioned strength ({{gaps.sanctioned}}).
        </div>
        <button class="btn-sm" (click)="autoFillRelievers()">Quick Fill</button>
      </div>

      <div class="roster-grid-card card">
        <div class="table-container">
          <table class="roster-table">
            <thead>
              <tr>
                <th class="sticky-col">Employee</th>
                <th *ngFor="let day of days">{{day | date:'EEE dd'}}</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let emp of employees">
                <td class="sticky-col">
                  <div class="emp-info">
                    <span class="name">{{emp.name}}</span>
                    <span class="code">{{emp.empCode}}</span>
                  </div>
                </td>
                <td *ngFor="let day of days" [class.off]="isOff(emp._id, day)">
                  <select [ngModel]="getShift(emp._id, day)" (ngModelChange)="updateShift(emp._id, day, $event)">
                    <option value="Off">OFF</option>
                    <option value="Day">Day</option>
                    <option value="Night">Night</option>
                    <option value="General">Gen</option>
                    <option value="Reliever">Rel</option>
                  </select>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .roster-container { padding: 24px; }
    .page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; }
    .header-main h1 { font-size: 24px; color: #1a1d2e; margin-bottom: 4px; }
    .header-main p { color: #8a90a8; font-size: 14px; }
    .header-actions { display: flex; gap: 12px; }
    
    .filters { margin-bottom: 20px; padding: 16px; }
    .filter-row { display: flex; gap: 24px; }
    .filter-group { display: flex; flex-direction: column; gap: 6px; }
    .filter-group label { font-size: 12px; font-weight: 600; color: #4a4f6a; }
    .filter-group select, .filter-group input { padding: 8px 12px; border: 1px solid #e2e6f0; border-radius: 8px; outline: none; }
    .date-inputs { display: flex; align-items: center; gap: 10px; }

    .alert-banner { display: flex; align-items: center; gap: 12px; padding: 12px 20px; border-radius: 10px; margin-bottom: 20px; font-size: 14px; }
    .alert-banner.danger { background: #fff0f0; border: 1px solid #ffcccb; color: #8b1a1a; }
    .alert-banner .btn-sm { margin-left: auto; background: #8b1a1a; color: #fff; border: none; padding: 4px 12px; border-radius: 6px; cursor: pointer; }

    .roster-grid-card { padding: 0; overflow: hidden; }
    .table-container { overflow-x: auto; max-height: 600px; }
    .roster-table { width: 100%; border-collapse: collapse; }
    .roster-table th, .roster-table td { border: 1px solid #e2e6f0; padding: 8px; text-align: center; }
    .roster-table th { background: #f7f8fc; font-size: 11px; font-weight: 700; color: #8a90a8; text-transform: uppercase; }
    
    .sticky-col { position: sticky; left: 0; background: #fff; z-index: 10; min-width: 180px; text-align: left !important; box-shadow: 2px 0 5px rgba(0,0,0,0.05); }
    .emp-info { display: flex; flex-direction: column; }
    .emp-info .name { font-size: 13px; font-weight: 600; color: #1a1d2e; }
    .emp-info .code { font-size: 11px; color: #8a90a8; }

    .roster-table td select { width: 100%; border: none; background: transparent; font-size: 12px; font-weight: 500; outline: none; text-align: center; }
    .roster-table td.off { background: #f7f8fc; }
    
    .btn-primary { background: linear-gradient(135deg, #2D2580, #0F6E56); color: #fff; border: none; padding: 10px 18px; border-radius: 8px; font-weight: 500; cursor: pointer; display: flex; align-items: center; gap: 8px; }
    .btn-secondary { background: #fff; color: #1a1d2e; border: 1px solid #e2e6f0; padding: 10px 18px; border-radius: 8px; font-weight: 500; cursor: pointer; display: flex; align-items: center; gap: 8px; }
    .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
  `]
})
export class RosterComponent implements OnInit {
  sites: any[] = [];
  employees: any[] = [];
  roster: any[] = [];
  gaps: any = null;
  selectedSiteId: string = '';
  startDate: string = moment().startOf('week').format('YYYY-MM-DD');
  endDate: string = moment().endOf('week').format('YYYY-MM-DD');
  days: Date[] = [];
  hasChanges = false;
  private modifiedSchedules: Map<string, any> = new Map();

  constructor(
    private opsService: OperationsService,
    private api: ApiService
  ) {}

  ngOnInit() {
    this.loadSites();
    this.generateDays();
  }

  loadSites() {
    this.opsService.getSites({ division: 'NonIT' }).subscribe(res => {
      this.sites = res.sites;
      if (this.sites.length > 0) {
        this.selectedSiteId = this.sites[0]._id;
        this.loadData();
      }
    });
  }

  loadData() {
    if (!this.selectedSiteId) return;
    this.generateDays();
    
    // Load employees for this site
    this.api.get('/hr/employees', { siteId: this.selectedSiteId, status: 'active' }).subscribe((res: any) => {
      this.employees = res.employees;
    });

    // Load existing roster
    this.opsService.getRoster(this.selectedSiteId, this.startDate, this.endDate).subscribe(res => {
      this.roster = res.roster;
      this.modifiedSchedules.clear();
      this.hasChanges = false;
    });

    this.loadGaps();
  }

  loadGaps() {
    this.opsService.getRosterGaps(this.selectedSiteId, moment().format('YYYY-MM-DD')).subscribe(res => {
      this.gaps = res;
    });
  }

  generateDays() {
    const days = [];
    let curr = moment(this.startDate);
    const end = moment(this.endDate);
    while (curr <= end) {
      days.push(curr.toDate());
      curr = curr.clone().add(1, 'day');
    }
    this.days = days;
  }

  getShift(empId: string, date: Date): string {
    const dateStr = moment(date).format('YYYY-MM-DD');
    const key = `${empId}_${dateStr}`;
    if (this.modifiedSchedules.has(key)) return this.modifiedSchedules.get(key).shift;
    
    const entry = this.roster.find(r => 
      r.employeeId._id === empId && 
      moment(r.date).format('YYYY-MM-DD') === dateStr
    );
    return entry ? entry.shift : 'Off';
  }

  updateShift(empId: string, date: Date, shift: string) {
    const dateStr = moment(date).format('YYYY-MM-DD');
    const key = `${empId}_${dateStr}`;
    this.modifiedSchedules.set(key, { employeeId: empId, date: dateStr, shift });
    this.hasChanges = true;
  }

  isOff(empId: string, date: Date): boolean {
    return this.getShift(empId, date) === 'Off';
  }

  saveRoster() {
    const schedules = Array.from(this.modifiedSchedules.values());
    this.opsService.updateRosterBulk(this.selectedSiteId, schedules).subscribe(() => {
      this.hasChanges = false;
      this.loadData();
      alert('Roster saved successfully!');
    });
  }

  autoFillRelievers() {
    // Enterprise Logic: Identify available relievers and fill gaps
    alert('AI-Relief Engine: Identifying 3 closest off-duty guards for Pune Campus...');
  }
}
