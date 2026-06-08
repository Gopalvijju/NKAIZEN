/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { SharedModule } from '@shared/shared.module';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment';

@Component({
  selector: 'nk-project-list',
  standalone: true,
  imports: [SharedModule],
  template: `
    <div class="page-header animate-fade-in">
      <div>
        <h1 class="page-title">Project Management</h1>
        <p class="page-subtitle">Track multi-site deployments and client projects</p>
      </div>
      <button class="btn-primary" (click)="openCreate()">
        <span class="material-icons-outlined">add</span>
        New Project
      </button>
    </div>

    <!-- New Project Modal -->
    <div class="modal-overlay" *ngIf="showModal" (click)="showModal = false">
      <div class="modal-box" (click)="$event.stopPropagation()">
        <h2 class="modal-title">New Project</h2>
        <div class="form-grid">
          <label>Project Name *<input [(ngModel)]="form.name" placeholder="e.g. Oberoi Security Deployment"></label>
          <label>Code *<input [(ngModel)]="form.code" placeholder="PRJ-005"></label>
          <label>Client<input [(ngModel)]="form.clientName" placeholder="Client name"></label>
          <label>Priority
            <select [(ngModel)]="form.priority">
              <option value="low">Low</option><option value="medium">Medium</option>
              <option value="high">High</option><option value="critical">Critical</option>
            </select>
          </label>
          <label>Start Date<input type="date" [(ngModel)]="form.startDate"></label>
          <label>End Date<input type="date" [(ngModel)]="form.endDate"></label>
          <label class="full">Description<input [(ngModel)]="form.description" placeholder="Short description"></label>
        </div>
        <div class="modal-actions">
          <button class="btn-ghost" (click)="showModal = false">Cancel</button>
          <button class="btn-primary" [disabled]="saving" (click)="saveProject()">{{ saving ? 'Saving…' : 'Create Project' }}</button>
        </div>
      </div>
    </div>

    <div class="card animate-fade-in mt-4">
      <div class="table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Project Name</th>
              <th>Client</th>
              <th>Status</th>
              <th>Progress</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let p of projects">
              <td class="bold">{{p.code}}</td>
              <td>{{p.name}}</td>
              <td>{{p.clientName}}</td>
              <td>
                <span class="status-pill" [class]="p.status">{{p.status | uppercase}}</span>
              </td>
              <td>
                <div class="progress-bar">
                  <div class="progress-fill" [style.width.%]="45"></div>
                </div>
              </td>
            </tr>
            <tr *ngIf="loading">
              <td colspan="5" class="empty-cell">Loading projects…</td>
            </tr>
            <tr *ngIf="!loading && error">
              <td colspan="5" class="empty-cell error-cell">
                {{error}} <button class="retry-btn" (click)="load()">Retry</button>
              </td>
            </tr>
            <tr *ngIf="!loading && !error && projects.length === 0">
              <td colspan="5" class="empty-cell">No projects yet. Click “New Project” to create one.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; padding: 24px; background: #f8fafc; min-height: 100%; }
    /* page-header, card, data-table, status-pill, empty-cell, btn-*, modal-*, form-grid
       are defined globally in styles.scss — only component-specific bits remain here */
    .bold { font-weight: 700; color: #0f172a; }
    .progress-bar { width: 100px; height: 6px; background: #f1f5f9; border-radius: 3px; }
    .progress-fill { height: 100%; background: #fbbf24; border-radius: 3px; }
    .mt-4 { margin-top: 20px; }
    .retry-btn { margin-left: 12px; background: #1e5fa8; color: #fff; border: none; border-radius: 6px; padding: 5px 14px; font-size: 12px; cursor: pointer; }
    .form-grid label { font-size: 11px; font-weight: 700; color: #6b7280; text-transform: uppercase; display: flex; flex-direction: column; gap: 5px; }
    .form-grid input, .form-grid select { padding: 9px 11px; border: 1px solid #d1d5db; border-radius: 7px; font-size: 13px; font-weight: 400; text-transform: none; color: #111; }
  `]
})
export class ProjectListComponent implements OnInit {
  projects: any[] = [];
  loading = true;
  error = '';
  showModal = false;
  saving = false;
  form: any = { priority: 'medium' };
  constructor(private http: HttpClient) {}
  ngOnInit() { this.load(); }
  load() {
    this.loading = true;
    this.error = '';
    this.http.get<any>(`${environment.apiUrl}/projects`).subscribe({
      next: (res) => { this.projects = res.projects || []; this.loading = false; },
      error: (err) => { this.error = err.error?.error || 'Failed to load projects.'; this.loading = false; }
    });
  }
  openCreate() {
    this.form = { priority: 'medium', status: 'active' };
    this.showModal = true;
  }
  saveProject() {
    if (!this.form.name?.trim() || !this.form.code?.trim()) { this.error = 'Name and Code are required.'; return; }
    this.saving = true;
    this.http.post<any>(`${environment.apiUrl}/projects`, this.form).subscribe({
      next: () => { this.saving = false; this.showModal = false; this.load(); },
      error: (err) => { this.saving = false; this.error = err.error?.error || 'Failed to create project.'; }
    });
  }
}
