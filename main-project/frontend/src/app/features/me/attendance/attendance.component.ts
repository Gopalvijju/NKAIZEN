/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { SharedModule } from '@shared/shared.module';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment';

@Component({
  selector: 'nk-me-attendance',
  standalone: true,
  imports: [SharedModule, RouterModule],
  template: `
    <div class="me-container animate-fade-in">
      <div class="page-header">
        <div>
          <a routerLink="/me" class="back-link">
            <span class="material-icons-outlined">arrow_back</span> My Portal
          </a>
          <h1 class="page-title">My Attendance</h1>
          <p class="page-subtitle">Daily attendance records</p>
        </div>
      </div>

      <div *ngIf="loading" class="loading-state">
        <div class="spinner"></div><p>Loading attendance...</p>
      </div>

      <div *ngIf="!loading" class="card">
        <div *ngIf="records.length === 0" class="empty-state">
          <span class="material-icons-outlined empty-icon">schedule</span>
          <p>No attendance records found.</p>
        </div>
        <table *ngIf="records.length > 0" class="data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th class="text-center">Check In</th>
              <th class="text-center">Check Out</th>
              <th class="text-center">Status</th>
              <th class="text-right">Hours</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let r of records">
              <td class="date-cell">{{ r.date | date:'EEE, dd MMM yyyy' }}</td>
              <td class="text-center">{{ r.checkIn || '—' }}</td>
              <td class="text-center">{{ r.checkOut || '—' }}</td>
              <td class="text-center">
                <span class="status-dot" [ngStyle]="{ background: statusColor(r.status) }"></span>
                <span class="status-text" [ngStyle]="{ color: statusColor(r.status) }">{{ r.status | titlecase }}</span>
              </td>
              <td class="text-right hours-cell">{{ r.hoursWorked !== null ? r.hoursWorked + 'h' : '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
  styles: [`
    .me-container { padding: 24px; max-width: 900px; }
    .page-header { margin-bottom: 24px; }
    .back-link { display: inline-flex; align-items: center; gap: 4px; font-size: 13px; color: #6366f1; text-decoration: none; margin-bottom: 8px; }
    .back-link:hover { color: #4f46e5; }
    .page-title { font-size: 24px; font-weight: 700; color: #111827; margin: 0; }
    .page-subtitle { font-size: 14px; color: #6b7280; margin: 4px 0 0; }
    .loading-state { text-align: center; padding: 48px; color: #6b7280; }
    .spinner { width: 40px; height: 40px; border: 3px solid #e5e7eb; border-top-color: #6366f1; border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 16px; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .card { background: #ffffff; border-radius: 12px; padding: 0; box-shadow: 0 1px 3px rgba(0,0,0,0.08); overflow: hidden; }
    .empty-state { text-align: center; padding: 48px; color: #9ca3af; }
    .empty-icon { font-size: 48px; display: block; margin-bottom: 8px; }
    .data-table { width: 100%; border-collapse: collapse; }
    .data-table thead th { background: #f9fafb; padding: 12px 16px; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: #6b7280; border-bottom: 1px solid #e5e7eb; }
    .data-table tbody tr { border-bottom: 1px solid #f3f4f6; }
    .data-table tbody tr:last-child { border-bottom: none; }
    .data-table tbody td { padding: 12px 16px; font-size: 14px; color: #374151; }
    .text-center { text-align: center; }
    .text-right { text-align: right; }
    .date-cell { font-weight: 500; color: #111827; }
    .hours-cell { font-family: monospace; font-weight: 600; }
    .status-dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 6px; vertical-align: middle; }
    .status-text { font-size: 13px; font-weight: 600; vertical-align: middle; }
  `]
})
export class MeAttendanceComponent implements OnInit {
  records: any[] = [];
  loading = true;

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.http.get<any>(`${environment.apiUrl}/me/attendance`).subscribe({
      next: (res) => { this.records = res.records || []; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  statusColor(status: string): string {
    const s = (status || '').toLowerCase();
    if (s === 'present') return '#10b981';
    if (s === 'absent') return '#ef4444';
    if (s === 'sunday' || s === 'saturday') return '#9ca3af';
    return '#6b7280';
  }
}
