import { Component } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { OnboardingService } from '../../../core/services/onboarding.service';

@Component({
  selector: 'app-step2-company',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div style="font-size:16px;font-weight:700;color:#111;margin-bottom:4px">Company details</div>
    <div style="font-size:13px;color:#6b7280;margin-bottom:20px">You can update these anytime in Settings</div>
    <form [formGroup]="form" (ngSubmit)="submit()">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:14px">
        <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Company Name *</label>
          <input formControlName="name" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px"></div>
        <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Company Type</label>
          <select formControlName="companyType" style="width:100%;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px">
            <option value="">Select type</option>
            <option value="pvt_ltd">Private Limited</option>
            <option value="llp">LLP</option>
            <option value="proprietorship">Proprietorship</option>
            <option value="partnership">Partnership</option>
            <option value="public_ltd">Public Limited</option>
          </select></div>
        <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">GST Number</label>
          <input formControlName="gstNumber" placeholder="27AABCS1234B1Z5" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px"></div>
        <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">CIN</label>
          <input formControlName="cin" placeholder="U74999MH2020PTC123456" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px"></div>
        <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">PAN</label>
          <input formControlName="pan" placeholder="AABCS1234B" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px"></div>
        <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">City</label>
          <input formControlName="city" placeholder="Mumbai" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px"></div>
        <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">State</label>
          <input formControlName="state" placeholder="Maharashtra" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px"></div>
      </div>
      <div *ngIf="error" style="color:#dc2626;font-size:12px;margin-bottom:12px">{{error}}</div>
      <div style="display:flex;justify-content:space-between">
        <button type="button" (click)="back()" style="background:#fff;color:#374151;border:1px solid #d1d5db;padding:9px 20px;border-radius:6px;font-size:13px;cursor:pointer">← Back</button>
        <button type="submit" [disabled]="loading" style="background:#1e5fa8;color:#fff;border:none;padding:9px 28px;border-radius:6px;font-weight:600;font-size:13px;cursor:pointer">Save & Continue →</button>
      </div>
    </form>
  `
})
export class Step2CompanyComponent {
  form: FormGroup;
  loading = false;
  error = '';

  constructor(private fb: FormBuilder, private svc: OnboardingService, private router: Router) {
    this.form = this.fb.group({ name: [''], companyType: [''], gstNumber: [''], cin: [''], pan: [''], city: [''], state: [''] });
  }

  back() { this.router.navigate(['/register/account']); }

  submit() {
    this.loading = true;
    const { city, state, ...rest } = this.form.value;
    this.svc.saveStep(2, { ...rest, address: { city, state } }).subscribe({
      next: () => this.router.navigate(['/register/sites']),
      error: (e: any) => { this.error = e.error?.error || 'Save failed'; this.loading = false; }
    });
  }
}
