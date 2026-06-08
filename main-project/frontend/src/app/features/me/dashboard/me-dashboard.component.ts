/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { SharedModule } from '@shared/shared.module';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment';

@Component({
  selector: 'nk-me-dashboard',
  standalone: true,
  imports: [SharedModule, RouterModule],
  template: `
    <!-- eslint-disable @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <div class="me-container animate-fade-in">
      <div class="page-header">
        <div>
          <h1 class="page-title">My Portal</h1>
          <p class="page-subtitle">Your personal employment information</p>
        </div>
      </div>

      <div *ngIf="loading" class="loading-state">
        <div class="spinner"></div>
        <p>Loading your profile...</p>
      </div>

      <div *ngIf="!loading" class="content-grid">
        <div class="profile-card">
          <div class="avatar-circle">{{ initials }}</div>
          <div class="profile-info">
            <h2 class="emp-name">{{ user.name || 'Employee' }}</h2>
            <span class="emp-code-badge">{{ user.empCode }}</span>
            <p class="designation">{{ user.designation }}</p>
            <p class="division">{{ user.division }} &bull; {{ user.sector }}</p>
          </div>
          <div class="detail-grid">
            <div class="detail-item">
              <span class="detail-label">Email</span>
              <span class="detail-value">{{ user.email || '—' }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">Phone</span>
              <span class="detail-value">{{ user.phone || '—' }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">Joined</span>
              <span class="detail-value">{{ user.joinDate | date:'mediumDate' }}</span>
            </div>
          </div>
        </div>

        <div class="nav-cards">
          <a routerLink="payslips" class="nav-card">
            <span class="material-icons-outlined nav-icon" style="color:#6366f1">receipt_long</span>
            <div class="nav-card-info">
              <h3>Payslips</h3>
              <p>View salary history and download payslips</p>
            </div>
            <span class="material-icons-outlined arrow-icon">chevron_right</span>
          </a>
          <a routerLink="leave" class="nav-card">
            <span class="material-icons-outlined nav-icon" style="color:#10b981">event_available</span>
            <div class="nav-card-info">
              <h3>Leave</h3>
              <p>Check balance and apply for leave</p>
            </div>
            <span class="material-icons-outlined arrow-icon">chevron_right</span>
          </a>
          <a routerLink="attendance" class="nav-card">
            <span class="material-icons-outlined nav-icon" style="color:#f59e0b">schedule</span>
            <div class="nav-card-info">
              <h3>Attendance</h3>
              <p>View your daily attendance records</p>
            </div>
            <span class="material-icons-outlined arrow-icon">chevron_right</span>
          </a>
          <a routerLink="documents" class="nav-card">
            <span class="material-icons-outlined nav-icon" style="color:#3b82f6">folder_open</span>
            <div class="nav-card-info">
              <h3>Documents</h3>
              <p>Access your employment documents</p>
            </div>
            <span class="material-icons-outlined arrow-icon">chevron_right</span>
          </a>
          <a routerLink="change-password" class="nav-card">
            <span class="material-icons-outlined nav-icon" style="color:#8b5cf6">lock_reset</span>
            <div class="nav-card-info">
              <h3>Change Password</h3>
              <p>Update your account password</p>
            </div>
            <span class="material-icons-outlined arrow-icon">chevron_right</span>
          </a>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .me-container { padding: 24px; max-width: 900px; }
    .page-header { margin-bottom: 24px; }
    .page-title { font-size: 24px; font-weight: 700; color: #111827; margin: 0; }
    .page-subtitle { font-size: 14px; color: #6b7280; margin: 4px 0 0; }
    .loading-state { text-align: center; padding: 48px; color: #6b7280; }
    .spinner { width: 40px; height: 40px; border: 3px solid #e5e7eb; border-top-color: #6366f1; border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 16px; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .content-grid { display: flex; flex-direction: column; gap: 24px; }
    .profile-card { background: #ffffff; border-radius: 16px; padding: 28px; box-shadow: 0 1px 4px rgba(0,0,0,0.08); display: flex; flex-direction: column; align-items: center; text-align: center; gap: 16px; }
    .avatar-circle { width: 80px; height: 80px; border-radius: 50%; background: #6366f1; color: #ffffff; font-size: 28px; font-weight: 700; display: flex; align-items: center; justify-content: center; }
    .emp-name { font-size: 22px; font-weight: 700; color: #111827; margin: 0; }
    .emp-code-badge { background: #ede9fe; color: #6366f1; padding: 3px 12px; border-radius: 20px; font-size: 13px; font-weight: 600; }
    .designation { color: #374151; font-size: 15px; margin: 4px 0 0; }
    .division { color: #6b7280; font-size: 13px; margin: 2px 0 0; }
    .detail-grid { display: flex; gap: 24px; flex-wrap: wrap; justify-content: center; margin-top: 8px; }
    .detail-item { display: flex; flex-direction: column; gap: 2px; }
    .detail-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: #9ca3af; }
    .detail-value { font-size: 14px; color: #111827; font-weight: 500; }
    .nav-cards { display: flex; flex-direction: column; gap: 12px; }
    .nav-card { display: flex; align-items: center; gap: 16px; background: #ffffff; border-radius: 12px; padding: 18px 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.07); text-decoration: none; transition: box-shadow 0.15s; }
    .nav-card:hover { box-shadow: 0 4px 12px rgba(0,0,0,0.12); }
    .nav-icon { font-size: 28px; }
    .nav-card-info { flex: 1; }
    .nav-card-info h3 { margin: 0; font-size: 15px; font-weight: 600; color: #111827; }
    .nav-card-info p { margin: 2px 0 0; font-size: 13px; color: #6b7280; }
    .arrow-icon { color: #d1d5db; }
  `]
})
export class MeDashboardComponent implements OnInit {
  user: any = {};
  loading = true;

  get initials(): string {
    const name: string = this.user.name || '';
    return name.split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase() || 'ME';
  }

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.http.get<any>(`${environment.apiUrl}/me`).subscribe({
      next: (res) => { this.user = res.user || {}; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }
}
