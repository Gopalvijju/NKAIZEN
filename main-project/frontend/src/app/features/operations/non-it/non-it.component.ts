import { Component, OnInit } from '@angular/core';
import { SharedModule } from '@shared/shared.module';
import { Router } from '@angular/router';

@Component({
  selector: 'nk-non-it-ops',
  standalone: true,
  imports: [SharedModule],
  template: `
    <!-- eslint-disable @angular-eslint/template/label-has-associated-control, @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <div class="page animate-fade-in">
      <header class="page-header">
        <div class="header-main">
          <h1 class="sec-title">Operations Command Center</h1>
          <p class="sec-sub">Select a module to manage site deployments, safety, and infrastructure.</p>
        </div>
      </header>

      <div class="grid-launchpad">        <div class="launch-card" *ngFor="let mod of modules" (click)="navigate(mod.route)">
          <div class="card-glow"></div>
          <div class="card-icon">
            <span class="material-icons-outlined">{{mod.icon}}</span>
          </div>
          <div class="card-content">
            <h3>{{mod.title}}</h3>
            <p>{{mod.description}}</p>
          </div>
          <div class="card-actions">
            <button class="btn-launch">
              Access Module
              <span class="material-icons-outlined">chevron_right</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page { padding: 32px; background: #f8fafc; min-height: calc(100vh - 64px); }
    .page-header { margin-bottom: 40px; }
    .sec-title { font-size: 28px; font-weight: 800; color: #0f172a; margin: 0; }
    .sec-sub { font-size: 14px; color: #64748b; margin-top: 6px; }

    .grid-launchpad {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 24px;
    }

    .launch-card {
      background: #fff;
      border: 1px solid #e2e8f0;
      border-radius: 24px;
      padding: 32px;
      position: relative;
      cursor: pointer;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      overflow: hidden;
      display: flex;
      flex-direction: column;
      gap: 20px;

      &:hover {
        transform: translateY(-8px);
        border-color: #fbbf24;
        box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
        
        .card-icon { background: #fbbf24; color: #000; transform: scale(1.1); }
        .btn-launch { background: #000; color: #fff; border-color: #000; }
        .card-glow { opacity: 1; }
      }
    }

    .card-glow {
      position: absolute;
      top: 0; left: 0; width: 100%; height: 100%;
      background: radial-gradient(circle at top right, rgba(251, 191, 36, 0.1), transparent 70%);
      opacity: 0; transition: 0.3s; pointer-events: none;
    }

    .card-icon {
      width: 56px;
      height: 56px;
      background: #f1f5f9;
      color: #fbbf24;
      border-radius: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: 0.3s;
      
      .material-icons-outlined { font-size: 28px; }
    }

    .card-content {
      h3 { font-size: 18px; font-weight: 700; color: #1e293b; margin: 0; }
      p { font-size: 13px; color: #64748b; line-height: 1.6; margin: 8px 0 0; }
    }

    .card-actions { margin-top: auto; }

    .btn-launch {
      width: 100%;
      padding: 12px;
      border: 1px solid #e2e8f0;
      background: #fff;
      border-radius: 12px;
      font-weight: 700;
      font-size: 13px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      transition: 0.2s;
    }

    .animate-fade-in { animation: fadeIn 0.6s ease-out; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
  `]
})
export class NonItOperationsComponent implements OnInit {
  modules = [
    { title: 'Project Management', icon: 'settings_suggest', route: '/operations/projects', description: 'Track multi-site deployments and high-level project milestones.' },
    { title: 'Incident Reporting', icon: 'report_problem', route: '/operations/incidents', description: 'Log and monitor safety breaches, SLA violations, and site incidents.' },
    { title: 'Asset Tracking', icon: 'inventory_2', route: '/operations/assets', description: 'Manage inventory, tools, and equipment assigned to field personnel.' },
    { title: 'Fleet Hub', icon: 'local_shipping', route: '/operations/fleet', description: 'Real-time vehicle monitoring, fuel logs, and maintenance alerts.' },
    { title: 'Site Deployment', icon: 'place', route: '/operations/sites', description: 'Manage guard rosters and site-specific operational protocols.' },
    { title: 'SSLG Hub', icon: 'verified', route: '/operations/sslg', description: 'Statutory compliance tracking and site safety audit logs.' }
  ];

  constructor(private router: Router) {}

  ngOnInit(): void {}

  navigate(route: string) {
    this.router.navigate([route]);
  }
}
