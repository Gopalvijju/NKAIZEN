import { Component, OnInit } from '@angular/core';
import { ApiService } from '@core/services/api.service';
import { NotificationService } from '@core/services/notification.service';
import { SharedModule } from '@shared/shared.module';

interface Requisition {
  _id: string;
  title: string;
  openings: number;
  location: string;
  urgency: string;
  status: string;
  description: string;
  createdAt: string;
}

@Component({
  selector: 'nk-requisitions',
  standalone: true,
  imports: [SharedModule],
  template: `
    <!-- eslint-disable @angular-eslint/template/label-has-associated-control, @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <div class="page animate-fade-in">
      <header class="page-header">
        <div>
          <h1 class="sec-title">Employee Requirement — Raise to HR</h1>
          <p class="sec-sub">Submit staffing requirements for your projects to the HR Department</p>
        </div>
        <button class="btn-enterprise" (click)="showForm = !showForm">
          <span class="material-icons-outlined">add</span> Raise Requirement
        </button>
      </header>

      <!-- Form -->
      <div class="card mb-4" *ngIf="showForm">
        <div class="card-title">
          <span class="material-icons-outlined">assignment_add</span> New Employee Requirement
        </div>
        <div class="form-grid">
          <div class="form-group">            <label>Role / Position Required *</label>
            <input [(ngModel)]="form.role" placeholder="e.g. Security Guard, Site Supervisor" />
          </div>
          <div class="form-group">            <label>Number of Resources *</label>
            <input type="number" [(ngModel)]="form.count" min="1" />
          </div>
          <div class="form-group">            <label>Deployment Location *</label>
            <input [(ngModel)]="form.location" placeholder="e.g. Hyderabad Site A" />
          </div>
          <div class="form-group">            <label>Urgency</label>
            <select [(ngModel)]="form.urgency">
              <option value="low">Low — within 30 days</option>
              <option value="normal">Normal — within 15 days</option>
              <option value="high">High — within 7 days</option>
              <option value="critical">Critical — ASAP</option>
            </select>
          </div>
          <div class="form-group full-width">            <label>Reason / Project Context</label>
            <textarea [(ngModel)]="form.reason" rows="3"
              placeholder="Brief description of why these resources are needed…"></textarea>
          </div>
        </div>
        <div class="form-actions">
          <button class="btn-ghost" (click)="showForm = false">Cancel</button>
          <button class="btn-enterprise" (click)="submit()" [disabled]="submitting">
            <span class="material-icons-outlined" *ngIf="!submitting">send</span>
            {{ submitting ? 'Submitting…' : 'Submit to HR' }}
          </button>
        </div>
      </div>

      <!-- Submitted requisitions list -->
      <div class="card">
        <div class="card-title">
          <span class="material-icons-outlined">list_alt</span> My Submitted Requirements
        </div>
        <div class="table-responsive">
          <table class="tbl">
            <thead>
              <tr>
                <th>Role</th><th>Location</th><th>Count</th>
                <th>Urgency</th><th>Status</th><th>Submitted On</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let r of requisitions">
                <td>
                  <strong>{{r.title}}</strong>
                  <div class="text-muted">{{r.description ? (r.description | slice:0:60) + (r.description.length > 60 ? '…' : '') : '—'}}</div>
                </td>
                <td>{{r.location}}</td>
                <td><span class="badge-count">{{r.openings}}</span></td>
                <td>
                  <span class="chip"
                    [class.chip-danger]="r.urgency === 'critical' || r.urgency === 'high'"
                    [class.chip-warn]="r.urgency === 'normal'"
                    [class.chip-info]="r.urgency === 'low'">
                    {{r.urgency | titlecase}}
                  </span>
                </td>
                <td><span class="chip chip-success">{{r.status | titlecase}}</span></td>
                <td>{{r.createdAt | date:'dd MMM yyyy'}}</td>
              </tr>
              <tr *ngIf="requisitions.length === 0">
                <td colspan="6" class="empty">No requirements submitted yet. Click "Raise Requirement" to get started.</td>
              </tr>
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
    .mb-4 { margin-bottom: 1.5rem; }
    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px; }
    .form-group { display: flex; flex-direction: column; gap: 6px; }
    .form-group.full-width { grid-column: span 2; }
    .form-group label { font-size: 12px; font-weight: 700; color: var(--text2); }
    .form-group input, .form-group select, .form-group textarea {
      padding: 10px 12px; border: 1px solid var(--border); border-radius: 8px;
      font-size: 14px; outline: none; background: var(--surface2);
    }
    .form-group input:focus, .form-group select:focus, .form-group textarea:focus {
      border-color: var(--brand-mid, #534AB7);
    }
    .form-actions { display: flex; justify-content: flex-end; gap: 12px; }
    .btn-ghost { background: transparent; border: 1px solid var(--border); color: var(--text2); padding: 10px 20px; border-radius: 10px; font-weight: 700; cursor: pointer; }
    .btn-enterprise { display: flex; align-items: center; gap: 6px; padding: 10px 20px; border-radius: 10px; background: var(--brand-primary, #2D2580); color: #fff; border: none; font-weight: 700; cursor: pointer; font-size: 13px; }
    .btn-enterprise:disabled { opacity: 0.6; cursor: not-allowed; }
    .tbl { width: 100%; border-collapse: collapse; font-size: 13px; }
    .tbl th { background: var(--surface2); padding: 10px 12px; text-align: left; font-weight: 700; color: var(--text2); font-size: 11px; text-transform: uppercase; }
    .tbl td { padding: 12px; border-bottom: 1px solid var(--border); }
    .chip { padding: 2px 10px; border-radius: 12px; font-size: 11px; font-weight: 700; }
    .chip-success { background: var(--success-bg, #e8faf0); color: var(--success-color, #22c55e); }
    .chip-warn    { background: var(--warn-bg,    #fff7ed); color: var(--warn-color,    #f59e0b); }
    .chip-danger  { background: var(--danger-bg,  #fef2f2); color: var(--danger-color,  #ef4444); }
    .chip-info    { background: var(--it-bg,      #e8f0fe); color: var(--it-color,      #1E5FA8); }
    .badge-count { background: var(--surface2); padding: 2px 10px; border-radius: 10px; font-weight: 700; font-size: 12px; }
    .text-muted { font-size: 11px; color: var(--text3); }
    .empty { text-align: center; color: var(--text3); padding: 24px; }
  `]
})
export class RequisitionsComponent implements OnInit {
  requisitions: Requisition[] = [];
  showForm = false;
  submitting = false;
  form = { role: '', count: 1, location: '', urgency: 'normal', reason: '' };

  constructor(private api: ApiService, private notify: NotificationService) {}

  ngOnInit(): void { this.loadRequisitions(); }

  loadRequisitions(): void {
    this.api.get<{ requisitions: Requisition[] }>('/recruitment/requisitions').subscribe({
      next: r => this.requisitions = r.requisitions || [],
      error: () => { this.requisitions = []; }
    });
  }

  submit(): void {
    if (!this.form.role.trim() || !this.form.location.trim() || this.form.count < 1) {
      this.notify.error('Validation', 'Role, location, and count are required.');
      return;
    }
    this.submitting = true;
    this.api.post<{ requisition: Requisition }>('/recruitment/requisitions', {
      role:     this.form.role.trim(),
      count:    this.form.count,
      location: this.form.location.trim(),
      urgency:  this.form.urgency,
      reason:   this.form.reason.trim()
    }).subscribe({
      next: r => {
        this.requisitions.unshift(r.requisition);
        this.showForm = false;
        this.submitting = false;
        this.form = { role: '', count: 1, location: '', urgency: 'normal', reason: '' };
        this.notify.success('Requirement submitted to HR successfully');
      },
      error: e => {
        this.submitting = false;
        this.notify.error('Error', e.error?.error || 'Failed to submit requirement.');
      }
    });
  }
}
