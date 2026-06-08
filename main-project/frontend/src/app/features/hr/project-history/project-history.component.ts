import { Component, OnInit } from '@angular/core';
import { ApiService } from '@core/services/api.service';
import { SharedModule } from '@shared/shared.module';

interface ProjectAssignment {
  projectId: string;
  projectName: string;
  clientName: string;
  role: string;
  location: string;
  startDate: string;
  endDate: string | null;
  status: 'active' | 'completed' | 'on_hold';
}

@Component({
  selector: 'nk-project-history',
  standalone: true,
  imports: [SharedModule],
  template: `
    <div class="page animate-fade-in">
      <header class="page-header">
        <div>
          <h1 class="sec-title">My Project History</h1>
          <p class="sec-sub">All projects you have been assigned to</p>
        </div>
      </header>

      <div class="card">
        <!-- Loading -->
        <div class="loading" *ngIf="loading">
          <span class="material-icons-outlined spin">autorenew</span> Loading project history…
        </div>

        <!-- Timeline -->
        <div class="timeline" *ngIf="!loading && assignments.length > 0">
          <div class="timeline-item" *ngFor="let a of assignments" [class.active]="a.status === 'active'">
            <div class="tl-dot" [class.dot-active]="a.status === 'active'"></div>
            <div class="tl-content">
              <div class="tl-header">
                <span class="project-name">{{a.projectName}}</span>
                <span class="chip"
                  [class.chip-success]="a.status === 'active'"
                  [class.chip-info]="a.status === 'completed'"
                  [class.chip-warn]="a.status === 'on_hold'">
                  {{a.status === 'on_hold' ? 'On Hold' : (a.status | titlecase)}}
                </span>
              </div>
              <div class="tl-meta">
                <span><span class="material-icons-outlined">business</span> {{a.clientName}}</span>
                <span><span class="material-icons-outlined">place</span> {{a.location}}</span>
                <span><span class="material-icons-outlined">badge</span> {{a.role}}</span>
              </div>
              <div class="tl-dates">
                <span class="date-val">{{a.startDate | date:'dd MMM yyyy'}}</span>
                <span class="date-sep">→</span>
                <span class="date-val">{{a.endDate ? (a.endDate | date:'dd MMM yyyy') : 'Present'}}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Empty state -->
        <div class="empty-state" *ngIf="!loading && assignments.length === 0">
          <span class="material-icons-outlined empty-icon">work_off</span>
          <p>No project assignments found for your profile.</p>
          <small>Contact HR if you believe this is incorrect.</small>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page { padding: 24px; }
    .page-header { margin-bottom: 24px; }
    .card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 24px; box-shadow: var(--shadow); }

    .timeline { display: flex; flex-direction: column; position: relative; padding-left: 32px; }
    .timeline::before { content: ''; position: absolute; left: 10px; top: 0; bottom: 0; width: 2px; background: var(--border); }

    .timeline-item { position: relative; padding-bottom: 28px; }
    .timeline-item:last-child { padding-bottom: 0; }

    .tl-dot { position: absolute; left: -26px; top: 4px; width: 14px; height: 14px; border-radius: 50%; background: var(--border); border: 2px solid var(--surface); }
    .tl-dot.dot-active { background: var(--success-color, #22c55e); }

    .tl-content { background: var(--bg, #f4f7fe); border: 1px solid var(--border); border-radius: 10px; padding: 16px; }
    .timeline-item.active .tl-content { border-color: var(--success-color, #22c55e); background: rgba(34,197,94,0.04); }

    .tl-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
    .project-name { font-size: 15px; font-weight: 700; color: var(--text); }

    .tl-meta { display: flex; gap: 20px; flex-wrap: wrap; margin-bottom: 10px; }
    .tl-meta span { display: flex; align-items: center; gap: 4px; font-size: 12px; color: var(--text2); }
    .tl-meta .material-icons-outlined { font-size: 14px; color: var(--text3); }

    .tl-dates { display: flex; align-items: center; gap: 8px; font-size: 12px; }
    .date-val { font-weight: 600; color: var(--brand-primary, #2D2580); }
    .date-sep { color: var(--text3); }

    .chip { padding: 2px 10px; border-radius: 12px; font-size: 11px; font-weight: 700; }
    .chip-success { background: var(--success-bg, #e8faf0); color: var(--success-color, #22c55e); }
    .chip-info    { background: var(--it-bg,      #e8f0fe); color: var(--it-color,      #1E5FA8); }
    .chip-warn    { background: var(--warn-bg,    #fff7ed); color: var(--warn-color,    #f59e0b); }

    .empty-state { text-align: center; padding: 48px 20px; color: var(--text3); }
    .empty-icon { font-size: 48px; display: block; margin-bottom: 16px; }
    .empty-state p { font-size: 14px; margin: 0 0 6px; }
    .empty-state small { font-size: 12px; }

    .loading { text-align: center; padding: 24px; color: var(--text3); display: flex; align-items: center; justify-content: center; gap: 8px; }
    .spin { animation: spin 1s linear infinite; }
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
  `]
})
export class ProjectHistoryComponent implements OnInit {
  assignments: ProjectAssignment[] = [];
  loading = true;

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.api.get<{ assignments: ProjectAssignment[] }>('/projects/assignments/me').subscribe({
      next: r => {
        this.assignments = r.assignments || [];
        this.loading = false;
      },
      error: () => {
        // Fallback mock data
        this.assignments = [
          {
            projectId: 'P001',
            projectName: 'ABC Bank Security Contract',
            clientName: 'ABC Bank',
            role: 'Security Guard',
            location: 'Hyderabad',
            startDate: '2025-01-15',
            endDate: null,
            status: 'active'
          },
          {
            projectId: 'P002',
            projectName: 'City Hospital Facility Mgmt',
            clientName: 'City Hospital',
            role: 'Housekeeping Staff',
            location: 'Mumbai',
            startDate: '2024-06-01',
            endDate: '2024-12-31',
            status: 'completed'
          }
        ];
        this.loading = false;
      }
    });
  }
}
