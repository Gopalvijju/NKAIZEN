import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { OnboardingService } from '../../../core/services/onboarding.service';

@Component({
  selector: 'app-step5-plan',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div style="font-size:16px;font-weight:700;color:#111;margin-bottom:4px">Choose your plan</div>
    <div style="font-size:13px;color:#6b7280;margin-bottom:20px">Start free. Upgrade anytime.</div>

    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-bottom:24px">
      <div *ngFor="let p of plans" (click)="selected=p.key" [style]="'border-radius:10px;padding:14px;cursor:pointer;text-align:center;border:' + (selected===p.key ? '2px solid #1e5fa8;background:#eff6ff' : '1px solid #e5e7eb;background:#fff')">
        <div style="font-weight:700;font-size:14px;color:#111;margin-bottom:4px">{{p.name}}</div>
        <div style="font-size:18px;font-weight:800;color:#1e5fa8;margin-bottom:4px">{{p.price}}</div>
        <div style="font-size:11px;color:#6b7280">{{p.seats}}</div>
      </div>
    </div>

    <div *ngIf="error" style="color:#dc2626;font-size:12px;margin-bottom:12px">{{error}}</div>
    <div style="display:flex;justify-content:space-between">
      <button (click)="back()" style="background:#fff;color:#374151;border:1px solid #d1d5db;padding:9px 20px;border-radius:6px;font-size:13px;cursor:pointer">← Back</button>
      <button (click)="submit()" [disabled]="loading" style="background:#1e5fa8;color:#fff;border:none;padding:9px 28px;border-radius:6px;font-weight:600;font-size:13px;cursor:pointer">
        {{ loading ? 'Setting up...' : 'Complete Setup →' }}
      </button>
    </div>
  `
})
export class Step5PlanComponent {
  plans = [
    { key: 'free', name: 'Free', price: '₹0/mo', seats: 'Up to 10 employees' },
    { key: 'basic', name: 'Basic', price: '₹2,999/mo', seats: 'Up to 100 employees' },
    { key: 'premium', name: 'Premium', price: '₹7,999/mo', seats: 'Unlimited employees' }
  ];
  selected = 'free';
  loading = false;
  error = '';

  constructor(private svc: OnboardingService, private router: Router) {}
  back() { this.router.navigate(['/register/bank']); }

  submit() {
    this.loading = true;
    this.svc.saveStep(5, { plan: this.selected }).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: (e: any) => { this.error = e.error?.error || 'Setup failed'; this.loading = false; }
    });
  }
}
