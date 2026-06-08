import { Component } from '@angular/core';
import { Router, NavigationEnd, RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-onboarding-wizard',
  standalone: true,
  imports: [CommonModule, RouterOutlet],
  template: `
    <div style="min-height:100vh;background:#f8fafc;display:flex;flex-direction:column;align-items:center;padding:32px 16px">
      <div style="width:100%;max-width:640px">
        <div style="text-align:center;margin-bottom:24px">
          <div style="font-size:22px;font-weight:800;color:#1e5fa8">NKAIZEN</div>
          <div style="font-size:13px;color:#6b7280;margin-top:2px">Company Setup</div>
        </div>

        <div style="display:flex;align-items:center;margin-bottom:28px">
          <ng-container *ngFor="let s of steps; let i = index">
            <div style="display:flex;align-items:center;gap:6px;flex:1">
              <div [style]="stepCircleStyle(s.n)">{{ isComplete(s.n) ? '✓' : s.n }}</div>
              <span [style]="stepLabelStyle(s.n)">{{s.label}}</span>
            </div>
            <div *ngIf="i < steps.length - 1" style="height:2px;flex:0.3;background:#e5e7eb;margin:0 4px"></div>
          </ng-container>
        </div>

        <div style="background:#fff;border-radius:12px;box-shadow:0 1px 3px rgba(0,0,0,0.1);padding:28px">
          <router-outlet></router-outlet>
        </div>
      </div>
    </div>
  `
})
export class OnboardingWizardComponent {
  steps = [
    { n: 1, label: 'Account' }, { n: 2, label: 'Company' },
    { n: 3, label: 'Sites' }, { n: 4, label: 'Bank & Payout' }, { n: 5, label: 'Plan' }
  ];
  currentStep = 1;
  completedSteps: number[] = [];

  constructor(private router: Router) {
    this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(() => {
      const url = this.router.url;
      if (url.includes('/company')) this.currentStep = 2;
      else if (url.includes('/sites')) this.currentStep = 3;
      else if (url.includes('/bank')) this.currentStep = 4;
      else if (url.includes('/plan')) this.currentStep = 5;
      else this.currentStep = 1;
    });
  }

  isComplete(n: number) { return this.completedSteps.includes(n); }
  isCurrent(n: number) { return this.currentStep === n; }

  stepCircleStyle(n: number): string {
    const bg = this.isComplete(n) ? '#059669' : this.isCurrent(n) ? '#1e5fa8' : '#e5e7eb';
    const color = (this.isComplete(n) || this.isCurrent(n)) ? '#fff' : '#9ca3af';
    return `width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;background:${bg};color:${color}`;
  }

  stepLabelStyle(n: number): string {
    const color = this.isCurrent(n) ? '#1e5fa8' : this.isComplete(n) ? '#059669' : '#9ca3af';
    const weight = this.isCurrent(n) ? '600' : '400';
    return `font-size:12px;font-weight:${weight};color:${color}`;
  }
}
