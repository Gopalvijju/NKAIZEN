/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { ApiService } from '@core/services/api.service';
import { NotificationService } from '@core/services/notification.service';
import { SharedModule } from '@shared/shared.module';

interface JobPosting {
  _id: string;
  title: string;
  department: string;
  openings: number;
  location: string;
  status: string;
  type: string;
  urgency?: string;
  createdAt: string;
}

interface Candidate {
  _id: string;
  name: string;
  email: string;
  phone: string;
  status: string;
  jobPostingId: { _id: string; title: string } | null;
  appliedAt: string;
}

@Component({
  selector: 'nk-hiring',
  standalone: true,
  imports: [SharedModule],
  template: `
    <!-- eslint-disable @angular-eslint/template/label-has-associated-control, @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <div class="page animate-fade-in">
      <header class="page-header">
        <div>
          <h1 class="sec-title">Hiring Process</h1>
          <p class="sec-sub">Manage job openings, HR requisitions, and candidate pipeline</p>
        </div>
        <button class="btn-enterprise" (click)="showJobForm = !showJobForm">
          <span class="material-icons-outlined">add</span> New Job Opening
        </button>
      </header>

      <!-- New Job Form -->
      <div class="card mb-4" *ngIf="showJobForm">
        <div class="card-title"><span class="material-icons-outlined">work</span> Create Job Opening</div>
        <div class="form-grid">          <div class="form-group">
            <label>Role / Title *</label>
            <input [(ngModel)]="newJob.title" placeholder="e.g. Security Guard, Site Supervisor" />
          </div>          <div class="form-group">
            <label>Department</label>
            <input [(ngModel)]="newJob.department" placeholder="e.g. Field Operations" />
          </div>          <div class="form-group">
            <label>No. of Openings *</label>
            <input type="number" [(ngModel)]="newJob.openings" min="1" />
          </div>          <div class="form-group">
            <label>Location *</label>
            <input [(ngModel)]="newJob.location" placeholder="e.g. Hyderabad" />
          </div>          <div class="form-group full-width">
            <label>Job Description</label>
            <textarea [(ngModel)]="newJob.description" rows="3" placeholder="Role responsibilities…"></textarea>
          </div>
        </div>
        <div class="form-actions">
          <button class="btn-ghost" (click)="showJobForm = false">Cancel</button>
          <button class="btn-enterprise" (click)="createJob()">Post Job</button>
        </div>
      </div>

      <!-- Tabs -->
      <div class="tab-bar mb-4">
        <button [class.active]="activeTab === 'jobs'" (click)="activeTab = 'jobs'">
          <span class="material-icons-outlined">work_outline</span> Job Openings
          <span class="count-badge">{{jobs.length}}</span>
        </button>
        <button [class.active]="activeTab === 'requisitions'" (click)="activeTab = 'requisitions'">
          <span class="material-icons-outlined">assignment</span> HR Requisitions
          <span class="count-badge">{{requisitions.length}}</span>
        </button>
        <button [class.active]="activeTab === 'candidates'" (click)="activeTab = 'candidates'">
          <span class="material-icons-outlined">people</span> Candidates
          <span class="count-badge">{{candidates.length}}</span>
        </button>
      </div>

      <!-- Job Openings Tab -->
      <div *ngIf="activeTab === 'jobs'" class="card">
        <div class="table-responsive">
          <table class="tbl">
            <thead>
              <tr><th>Role</th><th>Department</th><th>Location</th><th>Openings</th><th>Status</th><th>Posted On</th></tr>
            </thead>
            <tbody>
              <tr *ngFor="let j of jobs">
                <td><strong>{{j.title}}</strong></td>
                <td>{{j.department || '—'}}</td>
                <td>{{j.location || '—'}}</td>
                <td><span class="badge-count">{{j.openings}}</span></td>
                <td><span class="chip" [class.chip-success]="j.status === 'open'" [class.chip-warn]="j.status === 'paused'">{{j.status | titlecase}}</span></td>
                <td>{{j.createdAt | date:'dd MMM yyyy'}}</td>
              </tr>
              <tr *ngIf="jobs.length === 0"><td colspan="6" class="empty">No job openings yet.</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Requisitions Tab -->
      <div *ngIf="activeTab === 'requisitions'" class="card">
        <div class="card-sub">Employee requirements raised by the Sales team</div>
        <div class="table-responsive">
          <table class="tbl">
            <thead>
              <tr><th>Role Needed</th><th>Location</th><th>Count</th><th>Urgency</th><th>Status</th><th>Raised On</th></tr>
            </thead>
            <tbody>
              <tr *ngFor="let r of requisitions">
                <td><strong>{{r.title}}</strong></td>
                <td>{{r.location || '—'}}</td>
                <td>{{r.openings}}</td>
                <td><span class="chip" [class.chip-danger]="r.urgency === 'critical' || r.urgency === 'high'" [class.chip-warn]="r.urgency === 'normal'">{{r.urgency | titlecase}}</span></td>
                <td><span class="chip chip-success">{{r.status | titlecase}}</span></td>
                <td>{{r.createdAt | date:'dd MMM yyyy'}}</td>
              </tr>
              <tr *ngIf="requisitions.length === 0"><td colspan="6" class="empty">No requisitions received yet.</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Candidates Tab -->
      <div *ngIf="activeTab === 'candidates'" class="card">
        <div class="table-responsive">
          <table class="tbl">
            <thead>
              <tr><th>Name</th><th>Contact</th><th>Role Applied</th><th>Status</th><th>Applied On</th><th>Action</th></tr>
            </thead>
            <tbody>
              <tr *ngFor="let c of candidates">
                <td><strong>{{c.name}}</strong></td>
                <td>
                  <div>{{c.email}}</div>
                  <div class="text-muted">{{c.phone}}</div>
                </td>
                <td>{{c.jobPostingId?.title || '—'}}</td>
                <td>
                  <span class="chip"
                    [class.chip-warn]="c.status === 'applied'"
                    [class.chip-success]="c.status === 'offered' || c.status === 'hired'"
                    [class.chip-danger]="c.status === 'rejected'">
                    {{c.status | titlecase}}
                  </span>
                </td>
                <td>{{c.appliedAt | date:'dd MMM yyyy'}}</td>
                <td>
                  <select (change)="updateCandidateStatus(c._id, $any($event.target).value)" [value]="c.status">
                    <option value="applied">Applied</option>
                    <option value="screening">Screening</option>
                    <option value="interview">Interview</option>
                    <option value="offered">Offered</option>
                    <option value="hired">Hired</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </td>
              </tr>
              <tr *ngIf="candidates.length === 0"><td colspan="6" class="empty">No candidates found.</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page { padding: 24px; }
    .page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; }
    .card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 20px; box-shadow: var(--shadow); }
    .card-title { font-size: 15px; font-weight: 700; color: var(--text); margin-bottom: 16px; display: flex; align-items: center; gap: 8px; }
    .card-sub { font-size: 12px; color: var(--text3); margin-bottom: 12px; }
    .mb-4 { margin-bottom: 1.5rem; }
    .tab-bar { display: flex; gap: 8px; flex-wrap: wrap; }
    .tab-bar button { display: flex; align-items: center; gap: 6px; padding: 10px 16px; border-radius: 10px; border: 1px solid var(--border); background: var(--surface); color: var(--text2); font-size: 13px; font-weight: 600; cursor: pointer; transition: 0.2s; }
    .tab-bar button.active { background: var(--brand-primary, #2D2580); color: #fff; border-color: var(--brand-primary, #2D2580); }
    .count-badge { background: rgba(255,255,255,0.3); border-radius: 10px; padding: 0 6px; font-size: 11px; }
    .tab-bar button:not(.active) .count-badge { background: var(--surface2); color: var(--text3); }
    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px; }
    .form-group { display: flex; flex-direction: column; gap: 6px; }
    .form-group.full-width { grid-column: span 2; }
    .form-group label { font-size: 12px; font-weight: 700; color: var(--text2); }
    .form-group input, .form-group select, .form-group textarea { padding: 10px 12px; border: 1px solid var(--border); border-radius: 8px; font-size: 14px; outline: none; background: var(--surface2); }
    .form-group input:focus, .form-group select:focus, .form-group textarea:focus { border-color: var(--brand-mid, #534AB7); }
    .form-actions { display: flex; justify-content: flex-end; gap: 12px; }
    .btn-ghost { background: transparent; border: 1px solid var(--border); color: var(--text2); padding: 10px 20px; border-radius: 10px; font-weight: 700; cursor: pointer; }
    .btn-enterprise { display: flex; align-items: center; gap: 6px; padding: 10px 20px; border-radius: 10px; background: var(--brand-primary, #2D2580); color: #fff; border: none; font-weight: 700; cursor: pointer; font-size: 13px; }
    .tbl { width: 100%; border-collapse: collapse; font-size: 13px; }
    .tbl th { background: var(--surface2); padding: 10px 12px; text-align: left; font-weight: 700; color: var(--text2); font-size: 11px; text-transform: uppercase; }
    .tbl td { padding: 12px; border-bottom: 1px solid var(--border); }
    .tbl td select { padding: 4px 8px; font-size: 12px; border: 1px solid var(--border); border-radius: 6px; background: var(--surface); }
    .chip { padding: 2px 10px; border-radius: 12px; font-size: 11px; font-weight: 700; }
    .chip-success { background: var(--success-bg, #e8faf0); color: var(--success-color, #22c55e); }
    .chip-warn { background: var(--warn-bg, #fff7ed); color: var(--warn-color, #f59e0b); }
    .chip-danger { background: var(--danger-bg, #fef2f2); color: var(--danger-color, #ef4444); }
    .badge-count { background: var(--surface2); padding: 2px 10px; border-radius: 10px; font-weight: 700; font-size: 12px; }
    .text-muted { font-size: 11px; color: var(--text3); }
    .empty { text-align: center; color: var(--text3); padding: 24px; }
  `]
})
export class HiringComponent implements OnInit {
  activeTab: 'jobs' | 'requisitions' | 'candidates' = 'jobs';
  jobs: JobPosting[] = [];
  requisitions: JobPosting[] = [];
  candidates: Candidate[] = [];
  showJobForm = false;
  newJob = { title: '', department: '', openings: 1, location: '', description: '' };

  constructor(private api: ApiService, private notify: NotificationService) {}

  ngOnInit(): void {
    this.loadJobs();
    this.loadRequisitions();
    this.loadCandidates();
  }

  loadJobs(): void {
    this.api.get<{ jobs: JobPosting[] }>('/recruitment/jobs').subscribe({
      next: r => this.jobs = (r.jobs || []).filter((j: any) => j.type !== 'requisition'),
      error: () => { this.jobs = []; }
    });
  }

  loadRequisitions(): void {
    this.api.get<{ requisitions: JobPosting[] }>('/recruitment/requisitions').subscribe({
      next: r => this.requisitions = r.requisitions || [],
      error: () => { this.requisitions = []; }
    });
  }

  loadCandidates(): void {
    this.api.get<{ candidates: Candidate[] }>('/recruitment/candidates').subscribe({
      next: r => this.candidates = r.candidates || [],
      error: () => { this.candidates = []; }
    });
  }

  createJob(): void {
    if (!this.newJob.title || !this.newJob.location || this.newJob.openings < 1) {
      this.notify.error('Validation', 'Title, location and at least 1 opening are required.');
      return;
    }
    this.api.post<{ job: JobPosting }>('/recruitment/jobs', { ...this.newJob, type: 'opening' }).subscribe({
      next: r => {
        this.jobs.unshift(r.job);
        this.showJobForm = false;
        this.newJob = { title: '', department: '', openings: 1, location: '', description: '' };
        this.notify.success('Job posted successfully');
      },
      error: e => this.notify.error('Error', e.error?.error || 'Failed to create job.')
    });
  }

  updateCandidateStatus(candidateId: string, status: string): void {
    this.api.patch<{ candidate: Candidate }>(`/recruitment/candidates/${candidateId}/status`, { status }).subscribe({
      next: r => {
        this.candidates = this.candidates.map(c => c._id === candidateId ? { ...c, ...r.candidate } : c);
      },
      error: e => this.notify.error('Error', e.error?.error || 'Failed to update candidate status.')
    });
  }
}
