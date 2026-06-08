/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { SharedModule } from '@shared/shared.module';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { environment } from '@env/environment';

const PIPELINE_STAGES = ['applied', 'screening', 'interview', 'offered', 'joined'];

@Component({
  selector: 'nk-candidates',
  standalone: true,
  imports: [SharedModule],
  template: `
    <div class="page-header animate-fade-in">
      <div>
        <h1 class="page-title">Candidate Pipeline</h1>
        <p class="page-subtitle">Track applicants through the hiring stages</p>
      </div>
      <button class="btn-secondary" (click)="router.navigate(['/recruitment/jobs'])">← Job Postings</button>
    </div>

    <div class="card animate-fade-in">
      <div class="table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Applied Date</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let c of candidates">
              <td class="bold">{{c.name}}</td>
              <td>{{c.email}}</td>
              <td>{{c.phone}}</td>
              <td>{{c.appliedAt | date:'dd MMM yyyy'}}</td>
              <td>
                <span class="stage-pill" [class]="c.status">{{c.status | titlecase}}</span>
              </td>
              <td>
                <button class="btn-advance"
                  [disabled]="!canAdvance(c.status)"
                  (click)="advance(c)">
                  {{nextStage(c.status)}}
                </button>
                <button class="btn-offer" *ngIf="c.status !== 'hired' && c.status !== 'rejected'" (click)="openOffer(c)">Make Offer</button>
                <button class="btn-link" *ngIf="c.status === 'offered' || c.status === 'hired'" (click)="viewOfferLetter(c)">Offer Letter</button>
                <button class="btn-onboard" *ngIf="c.status === 'offered'" (click)="onboard(c)">Onboard</button>
                <button class="btn-reject" *ngIf="c.status !== 'joined' && c.status !== 'hired' && c.status !== 'rejected'"
                  (click)="reject(c)">Reject</button>
              </td>
            </tr>
            <tr *ngIf="candidates.length === 0 && !loading">
              <td colspan="6" class="empty-cell">No candidates found yet.</td>
            </tr>
            <tr *ngIf="loading">
              <td colspan="6" class="empty-cell">Loading...</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Offer modal -->
      <div class="modal-overlay" *ngIf="offerFor" (click)="offerFor = null">
        <div class="modal-box" (click)="$event.stopPropagation()">
          <h2 class="modal-title">Make Offer — {{offerFor.name}}</h2>
          <div class="form-grid">
            <label>Designation *<input [(ngModel)]="offer.designation" placeholder="e.g. Security Guard"></label>
            <label>Grade<input [(ngModel)]="offer.grade" placeholder="G3"></label>
            <label>Annual CTC (₹) *<input type="number" [(ngModel)]="offer.ctc" placeholder="360000"></label>
            <label>Joining Date *<input type="date" [(ngModel)]="offer.joiningDate"></label>
          </div>
          <div class="modal-actions">
            <button class="btn-ghost" (click)="offerFor = null">Cancel</button>
            <button class="btn-primary" [disabled]="saving" (click)="submitOffer()">{{saving ? 'Sending…' : 'Send Offer'}}</button>
          </div>
        </div>
      </div>

      <div class="toast" *ngIf="toast">{{toast}}</div>
    </div>
  `,
  styles: [`
    .stage-pill { padding: 3px 10px; border-radius: 12px; font-size: 11px; font-weight: 700; text-transform: uppercase; }
    .stage-pill.applied { background: #eff6ff; color: #2563eb; }
    .stage-pill.screening, .stage-pill.screened { background: #fef9c3; color: #b45309; }
    .stage-pill.interview, .stage-pill.interview_scheduled, .stage-pill.interview_done { background: #faf5ff; color: #7c3aed; }
    .stage-pill.offered { background: #ecfdf5; color: #059669; }
    .stage-pill.joined, .stage-pill.hired { background: #f0fdf4; color: #16a34a; }
    .stage-pill.rejected { background: #fef2f2; color: #dc2626; }
    .btn-advance { background: #2563eb; color: #ffffff; border: none; border-radius: 6px; padding: 4px 10px; font-size: 11px; font-weight: 700; cursor: pointer; margin-right: 6px; }
    .btn-advance:disabled { background: #e5e7eb; color: #9ca3af; cursor: not-allowed; }
    .btn-reject { background: none; border: 1px solid #dc2626; color: #dc2626; border-radius: 6px; padding: 4px 10px; font-size: 11px; font-weight: 700; cursor: pointer; }
    .btn-offer { background: #059669; color: #fff; border: none; border-radius: 6px; padding: 4px 10px; font-size: 11px; font-weight: 700; cursor: pointer; margin-right: 6px; }
    .btn-onboard { background: #7c3aed; color: #fff; border: none; border-radius: 6px; padding: 4px 10px; font-size: 11px; font-weight: 700; cursor: pointer; margin-right: 6px; }
    .btn-link { background: none; border: none; color: #1e5fa8; font-size: 11px; font-weight: 700; cursor: pointer; margin-right: 6px; }
    .empty-cell { text-align: center; color: #9ca3af; padding: 40px; }
    .form-grid label { font-size: 11px; font-weight: 700; color: #6b7280; text-transform: uppercase; display: flex; flex-direction: column; gap: 5px; }
    .form-grid input { padding: 9px 11px; border: 1px solid #d1d5db; border-radius: 7px; font-size: 13px; font-weight: 400; text-transform: none; color: #111; }
    .toast { position: fixed; bottom: 24px; right: 24px; background: #16a34a; color: #fff; padding: 12px 18px; border-radius: 10px; font-size: 13px; font-weight: 600; box-shadow: 0 8px 24px rgba(0,0,0,0.15); }
  `]
})
export class CandidatesComponent implements OnInit {
  candidates: any[] = [];
  loading = true;
  offerFor: any = null;
  offer: any = { grade: 'G3' };
  saving = false;
  toast = '';

  constructor(private http: HttpClient, public router: Router) {}

  ngOnInit() { this.load(); }

  load() {
    this.loading = true;
    this.http.get<any>(`${environment.apiUrl}/recruitment/candidates`).subscribe({
      next: (res) => { this.candidates = res.candidates || []; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  openOffer(c: any) { this.offerFor = c; this.offer = { grade: 'G3', designation: '', ctc: null, joiningDate: '' }; }

  submitOffer() {
    if (!this.offer.designation || !this.offer.ctc || !this.offer.joiningDate) { this.showToast('Designation, CTC and Joining Date are required'); return; }
    this.saving = true;
    this.http.post(`${environment.apiUrl}/recruitment/candidates/${this.offerFor._id}/offer`, this.offer).subscribe({
      next: () => { this.saving = false; this.offerFor = null; this.showToast('Offer sent'); this.load(); },
      error: (e: any) => { this.saving = false; this.showToast(e.error?.error || 'Failed to send offer'); }
    });
  }

  viewOfferLetter(c: any) {
    this.http.get(`${environment.apiUrl}/recruitment/candidates/${c._id}/offer-letter`, { responseType: 'blob' }).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(new Blob([blob], { type: 'text/html' }));
        window.open(url, '_blank');
        setTimeout(() => window.URL.revokeObjectURL(url), 10000);
      },
      error: () => this.showToast('Could not open offer letter')
    });
  }

  onboard(c: any) {
    this.http.post<any>(`${environment.apiUrl}/recruitment/candidates/${c._id}/onboard`, { sector: 'Security' }).subscribe({
      next: () => { this.showToast(`${c.name} marked hired — ready for HR onboarding`); this.load(); },
      error: () => this.showToast('Onboarding handoff failed')
    });
  }

  private showToast(msg: string) { this.toast = msg; setTimeout(() => this.toast = '', 3000); }

  canAdvance(status: string): boolean {
    const idx = PIPELINE_STAGES.indexOf(status);
    return idx >= 0 && idx < PIPELINE_STAGES.length - 1;
  }

  nextStage(status: string): string {
    const idx = PIPELINE_STAGES.indexOf(status);
    if (idx < 0 || idx >= PIPELINE_STAGES.length - 1) return '—';
    return `→ ${PIPELINE_STAGES[idx + 1].charAt(0).toUpperCase() + PIPELINE_STAGES[idx + 1].slice(1)}`;
  }

  advance(candidate: any) {
    const idx = PIPELINE_STAGES.indexOf(candidate.status);
    if (idx < 0 || idx >= PIPELINE_STAGES.length - 1) return;
    const nextStatus = PIPELINE_STAGES[idx + 1];
    this.updateStatus(candidate, nextStatus);
  }

  reject(candidate: any) {
    this.updateStatus(candidate, 'rejected');
  }

  private updateStatus(candidate: any, status: string) {
    this.http.patch<any>(`${environment.apiUrl}/recruitment/candidates/${candidate._id}/status`, { status }).subscribe({
      next: (res) => {
        candidate.status = res.candidate?.status || status;
      }
    });
  }
}
