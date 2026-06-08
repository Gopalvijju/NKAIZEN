/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { ApiService } from '@core/services/api.service';
import { SharedModule } from '@shared/shared.module';
import moment from 'moment';

@Component({
  selector: 'nk-attendance',
  standalone: true,
  imports: [SharedModule],
  template: `
    <!-- eslint-disable @angular-eslint/template/label-has-associated-control, @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <div class="attendance-container animate-fade-in">
      <header class="page-header">
        <div class="header-main">
          <h1>Attendance Tracking</h1>
          <p>Workforce Monitoring & Shift Management</p>
        </div>
        <div class="header-actions">
           <button class="btn-outline-sm" (click)="downloadAttendance('excel')">
             <span class="material-icons-outlined">table_view</span> XLS Export
           </button>
           <button class="btn-outline-sm" (click)="downloadAttendance('pdf')">
             <span class="material-icons-outlined">picture_as_pdf</span> PDF Export
           </button>
        </div>
      </header>

      <div class="filters card">
        <div class="filter-row">          <div class="filter-group">
            <label>Reporting Date</label>
            <input type="date" [(ngModel)]="selectedDate" (change)="loadAttendance()">
          </div>          <div class="filter-group">
            <label>Business Sector</label>
            <select [(ngModel)]="selectedSector" (change)="loadAttendance()">
              <option value="Both">All Sectors</option>
              <option value="IT">IT Division</option>
              <option value="NonIT">Non-IT Division</option>
            </select>
          </div>          <div class="filter-group">
            <label>Shift Filter</label>
            <select>
              <option value="">All Shifts</option>
              <option value="Day">Day Shift</option>
              <option value="Night">Night Shift</option>
            </select>
          </div>
          <button class="btn-primary" (click)="loadAttendance()">
             <span class="material-icons-outlined">refresh</span> Refresh Data
          </button>
        </div>
      </div>

      <div class="attendance-table card mt-4">
        <div class="card-header">
           <h3>Daily Muster Roll - {{selectedDate | date}}</h3>
           <span class="badge">{{attendanceData.length}} Staff Records</span>
        </div>
        <div class="table-container">
          <table class="premium-table">
            <thead>
              <tr>
                <th>Emp ID</th>
                <th>Employee Name</th>
                <th>Sector</th>
                <th>Site/Project</th>
                <th>In Time</th>
                <th>Out Time</th>
                <th>Status</th>
                <th class="text-center">Action Catalogue</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let record of attendanceData">
                <td class="id-cell">{{record.employeeId?.employeeId}}</td>
                <td><strong>{{record.employeeId?.name}}</strong></td>
                <td><span class="tag">{{record.employeeId?.division}}</span></td>
                <td>{{record.siteId?.name || record.projectId?.name || 'HO Office'}}</td>
                <td class="time">{{record.checkIn | date:'HH:mm'}}</td>
                <td class="time">{{record.checkOut | date:'HH:mm'}}</td>
                <td>
                  <span class="badge" [class]="record.status">{{record.status | uppercase}}</span>
                </td>
                <td>
                   <div class="action-catalogue">
                      <button class="action-item view" title="View Shift Logs"><span class="material-icons-outlined">visibility</span></button>
                      <button class="action-item edit" title="Regularize Attendance"><span class="material-icons-outlined">edit</span></button>
                   </div>
                </td>
              </tr>
              <tr *ngIf="attendanceData.length === 0">
                <td colspan="8" class="empty-state">No attendance records found for this selection.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host { --primary: #fbbf24; --bg: #f9fafb; }
    .attendance-container { padding: 30px; background: var(--bg); min-height: 100vh; font-family: 'Outfit', sans-serif; }
    
    .page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px; }
    .header-main h1 { font-size: 28px; font-weight: 800; color: #111827; margin: 0; }
    .header-main p { color: #6b7280; font-size: 14px; margin: 4px 0 0; }

    .card { background: #fff; border-radius: 16px; border: 1px solid #e5e7eb; box-shadow: 0 1px 3px rgba(0,0,0,0.05); overflow: hidden; }
    .filters { padding: 24px; }
    .filter-row { display: flex; gap: 24px; align-items: flex-end; }
    .filter-group { display: flex; flex-direction: column; gap: 8px; }
    .filter-group label { font-size: 11px; font-weight: 800; color: #6b7280; text-transform: uppercase; letter-spacing: 0.05em; }
    .filter-group input, .filter-group select { padding: 10px 14px; border: 1px solid #d1d5db; border-radius: 8px; font-size: 14px; min-width: 180px; }

    .btn-primary { background: #2D2580; color: #fff; border: none; padding: 12px 24px; border-radius: 8px; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 8px; }
    .btn-outline-sm { display: flex; align-items: center; gap: 6px; padding: 10px 18px; border-radius: 8px; border: 1px solid #d1d5db; background: #fff; font-size: 13px; font-weight: 700; cursor: pointer; }

    .card-header { padding: 20px 24px; border-bottom: 1px solid #f3f4f6; display: flex; justify-content: space-between; align-items: center; }
    .premium-table { width: 100%; border-collapse: collapse; }
    .premium-table th { background: #f9fafb; padding: 16px 24px; text-align: left; font-size: 11px; font-weight: 800; color: #6b7280; text-transform: uppercase; border-bottom: 1px solid #e5e7eb; }
    .premium-table td { padding: 16px 24px; border-bottom: 1px solid #f3f4f6; font-size: 14px; }
    
    .id-cell { font-family: 'JetBrains Mono', monospace; font-weight: 600; color: #2563eb; }
    .tag { background: #f3f4f6; padding: 4px 10px; border-radius: 6px; font-size: 11px; font-weight: 700; color: #4b5563; }
    .time { font-weight: 700; color: #4b5563; }

    .badge { padding: 4px 12px; border-radius: 20px; font-size: 10px; font-weight: 800; text-transform: uppercase; }
    .badge.present { background: #ecfdf5; color: #059669; }
    .badge.absent { background: #fef2f2; color: #dc2626; }
    .badge.late { background: #fffbeb; color: #d97706; }

    .action-catalogue { display: flex; gap: 8px; justify-content: center; }
    .action-item { padding: 8px; border-radius: 6px; border: 1px solid #e5e7eb; background: #fff; cursor: pointer; color: #6b7280; transition: 0.2s; }
    .action-item:hover { border-color: #2D2580; color: #2D2580; background: #f5f3ff; }

    .mt-4 { margin-top: 2rem; }
    .text-center { text-align: center; }
    .empty-state { text-align: center; padding: 40px; color: #9ca3af; font-style: italic; }
  `]
})
export class AttendanceComponent implements OnInit {
  selectedDate = new Date().toISOString().split('T')[0];
  selectedSector = 'Both';
  attendanceData: any[] = [];

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.loadAttendance();
  }

  loadAttendance() {
    this.api.get<any>('/attendance/daily', {
      date: this.selectedDate,
      sector: this.selectedSector === 'Both' ? '' : this.selectedSector
    }).subscribe(res => {
      this.attendanceData = res.attendance || [];
    });
  }

  downloadAttendance(format: string) {
    const filename = `Attendance_Muster_${moment(this.selectedDate).format('YYYY_MM_DD')}.${format}`;
    const blob = new Blob([`Enterprise Attendance Log for ${this.selectedDate}`], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  }
}
