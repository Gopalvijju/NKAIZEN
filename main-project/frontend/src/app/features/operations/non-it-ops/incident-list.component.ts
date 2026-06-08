/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { SharedModule } from '@shared/shared.module';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment';

@Component({
  selector: 'nk-incident-list',
  standalone: true,
  imports: [SharedModule],
  template: `
    <div class="page-header animate-fade-in">
      <div>
        <h1 class="page-title">Operational Incidents</h1>
        <p class="page-subtitle">Real-time safety and operational breach monitoring</p>
      </div>
      <button class="btn-primary" (click)="reportIncident()">
        <span class="material-icons-outlined">add_alert</span>
        Report New Incident
      </button>
    </div>

    <div class="stats-row animate-fade-in">
      <div class="stat-card critical">
        <div class="label">Open Critical</div>
        <div class="value">{{criticalCount}}</div>
      </div>
      <div class="stat-card">
        <div class="label">Total This Month</div>
        <div class="value">{{incidents.length}}</div>
      </div>
    </div>

    <div class="card animate-fade-in mt-4">
      <div class="table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th>Type</th>
              <th>Description</th>
              <th>Site</th>
              <th>Status</th>
              <th>Reported By</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let inc of incidents">
              <td>
                <span class="type-badge" [class]="inc.type">{{inc.type | titlecase}}</span>
              </td>
              <td class="desc-cell">{{inc.description}}</td>
              <td>{{inc.siteId}}</td>
              <td>
                <span class="status-pill" [class]="inc.status">{{inc.status | uppercase}}</span>
              </td>
              <td>{{inc.reportedBy}}</td>
              <td>
                <button class="btn-icon"><span class="material-icons-outlined">visibility</span></button>
              </td>
            </tr>
            <tr *ngIf="loading">
              <td colspan="6" class="empty-cell">Loading incidents…</td>
            </tr>
            <tr *ngIf="!loading && error">
              <td colspan="6" class="empty-cell error-cell">{{error}} <button class="retry-btn" (click)="load()">Retry</button></td>
            </tr>
            <tr *ngIf="!loading && !error && incidents.length === 0">
              <td colspan="6" class="empty-cell">No incidents reported yet.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
  styles: [`
    .type-badge { padding: 4px 8px; border-radius: 4px; font-size: 11px; font-weight: 700; }
    .type-badge.safety { background: #fee2e2; color: #b91c1c; }
    .type-badge.operational { background: #e0f2fe; color: #0369a1; }
    .status-pill { padding: 2px 6px; border-radius: 10px; font-size: 10px; font-weight: 800; border: 1px solid #e5e7eb; }
    .status-pill.open { color: #dc2626; border-color: #fca5a5; }
    .desc-cell { max-width: 300px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .mt-4 { margin-top: 24px; }
  `]
})
export class IncidentListComponent implements OnInit {
  incidents: any[] = [];
  criticalCount = 0;
  loading = true;
  error = '';

  constructor(private http: HttpClient) {}

  ngOnInit() { this.load(); }

  load() {
    this.loading = true;
    this.error = '';
    this.http.get<any>(`${environment.apiUrl}/incidents`).subscribe({
      next: (res) => {
        this.incidents = res.incidents || [];
        this.criticalCount = this.incidents.filter(i => i.severity === 'critical' && i.status === 'open').length;
        this.loading = false;
      },
      error: (err) => { this.error = err.error?.error || 'Failed to load incidents.'; this.loading = false; }
    });
  }

  reportIncident() { alert('Reporting form coming soon!'); }
}
