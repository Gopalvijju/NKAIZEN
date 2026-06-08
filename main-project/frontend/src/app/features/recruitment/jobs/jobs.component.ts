/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { SharedModule } from '@shared/shared.module';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { environment } from '@env/environment';

@Component({
  selector: 'nk-jobs',
  standalone: true,
  imports: [SharedModule],
  template: `
    <div class="page-header animate-fade-in">
      <div>
        <h1 class="page-title">Job Postings</h1>
        <p class="page-subtitle">Active openings and hiring pipeline</p>
      </div>
      <div class="header-actions">
        <button class="btn-secondary mr-2" (click)="router.navigate(['/recruitment/candidates'])">View Candidates</button>
        <button class="btn-primary" (click)="showForm = !showForm">+ Post Job</button>
      </div>
    </div>

    <div class="card animate-fade-in" *ngIf="showForm">
      <h3 class="form-title">New Job Posting</h3>
      <div class="form-grid">
        <div class="form-group">
          <label>Title</label>
          <input type="text" [(ngModel)]="newJob.title" placeholder="e.g. Security Guard" class="form-control">
        </div>
        <div class="form-group">
          <label>Department</label>
          <input type="text" [(ngModel)]="newJob.department" placeholder="e.g. Security Operations" class="form-control">
        </div>
        <div class="form-group">
          <label>Location</label>
          <input type="text" [(ngModel)]="newJob.location" placeholder="City, State" class="form-control">
        </div>
        <div class="form-group">
          <label>Type</label>
          <select [(ngModel)]="newJob.type" class="form-control">
            <option value="full-time">Full Time</option>
            <option value="part-time">Part Time</option>
            <option value="contract">Contract</option>
          </select>
        </div>
        <div class="form-group">
          <label>Openings</label>
          <input type="number" [(ngModel)]="newJob.openings" min="1" class="form-control">
        </div>
        <div class="form-group">
          <label>Closing Date</label>
          <input type="date" [(ngModel)]="newJob.closingDate" class="form-control">
        </div>
      </div>
      <div class="form-actions">
        <button class="btn-secondary" (click)="showForm = false">Cancel</button>
        <button class="btn-primary" (click)="postJob()">Post Job</button>
      </div>
      <div class="alert-success" *ngIf="posted">Job posted successfully!</div>
    </div>

    <div class="card animate-fade-in">
      <div class="table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Department</th>
              <th>Location</th>
              <th>Type</th>
              <th>Openings</th>
              <th>Closing Date</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let job of jobs">
              <td class="bold">{{job.title}}</td>
              <td>{{job.department}}</td>
              <td>{{job.location}}</td>
              <td>{{job.type | titlecase}}</td>
              <td>{{job.openings}}</td>
              <td>{{job.closingDate | date:'dd MMM yyyy'}}</td>
              <td><span class="status-pill" [class]="job.status">{{job.status | uppercase}}</span></td>
            </tr>
            <tr *ngIf="jobs.length === 0 && !loading">
              <td colspan="7" class="empty-cell">No job postings found. Create one above.</td>
            </tr>
            <tr *ngIf="loading">
              <td colspan="7" class="empty-cell">Loading...</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
  styles: [`
    .header-actions { display: flex; gap: 8px; }
    .mr-2 { margin-right: 8px; }
    .form-title { font-size: 16px; font-weight: 700; color: #111827; margin: 0 0 20px; }
    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .form-group { display: flex; flex-direction: column; gap: 6px; }
    .form-group label { font-size: 12px; font-weight: 700; color: #374151; text-transform: uppercase; }
    .form-control { border: 1px solid #e5e7eb; border-radius: 8px; padding: 8px 12px; font-size: 14px; color: #111827; }
    .form-actions { display: flex; gap: 8px; margin-top: 20px; justify-content: flex-end; }
    .alert-success { margin-top: 12px; background: #ecfdf5; color: #059669; padding: 10px 14px; border-radius: 8px; font-size: 13px; font-weight: 600; }
    .status-pill { padding: 3px 10px; border-radius: 12px; font-size: 11px; font-weight: 700; }
    .status-pill.open { background: #ecfdf5; color: #059669; }
    .status-pill.closed { background: #fef2f2; color: #dc2626; }
    .status-pill.draft { background: #f3f4f6; color: #6b7280; }
    .empty-cell { text-align: center; color: #9ca3af; padding: 40px; }
  `]
})
export class JobsComponent implements OnInit {
  jobs: any[] = [];
  loading = true;
  showForm = false;
  posted = false;
  newJob: any = { title: '', department: '', location: '', type: 'full-time', openings: 1, closingDate: '' };

  constructor(private http: HttpClient, public router: Router) {}

  ngOnInit() {
    this.http.get<any>(`${environment.apiUrl}/recruitment/jobs`).subscribe({
      next: (res) => { this.jobs = res.jobs || []; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  postJob() {
    this.http.post<any>(`${environment.apiUrl}/recruitment/jobs`, this.newJob).subscribe({
      next: (res) => {
        if (res.job) this.jobs = [res.job, ...this.jobs];
        this.posted = true;
        this.newJob = { title: '', department: '', location: '', type: 'full-time', openings: 1, closingDate: '' };
        setTimeout(() => { this.showForm = false; this.posted = false; }, 2000);
      }
    });
  }
}
