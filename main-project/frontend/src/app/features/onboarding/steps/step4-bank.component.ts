import { Component } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { OnboardingService } from '../../../core/services/onboarding.service';

@Component({
  selector: 'app-step4-bank',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div style="font-size:16px;font-weight:700;color:#111;margin-bottom:4px">Bank & Payout Setup</div>
    <div style="font-size:13px;color:#6b7280;margin-bottom:20px">How should salaries be disbursed? You can change this later in Settings → Payout.</div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:20px">
      <div (click)="mode='own_razorpayx'" [style]="'border-radius:10px;padding:16px;cursor:pointer;border:' + (mode==='own_razorpayx' ? '2px solid #1e5fa8;background:#eff6ff' : '1px solid #e5e7eb;background:#fff') + ';position:relative'">
        <div *ngIf="mode==='own_razorpayx'" style="position:absolute;top:-10px;left:12px;background:#1e5fa8;color:#fff;font-size:10px;font-weight:700;padding:2px 10px;border-radius:10px">RECOMMENDED</div>
        <div style="font-weight:700;font-size:13px;color:#1e5fa8;margin-bottom:8px">Use Your Own RazorpayX</div>
        <ul style="font-size:12px;color:#374151;padding-left:16px;margin:0;line-height:1.9">
          <li>You control funds directly</li><li>Money goes straight to employees</li>
          <li>Requires RazorpayX Business account</li>
        </ul>
      </div>
      <div (click)="mode='nkaizen_managed'" [style]="'border-radius:10px;padding:16px;cursor:pointer;border:' + (mode==='nkaizen_managed' ? '2px solid #1e5fa8;background:#eff6ff' : '1px solid #e5e7eb;background:#f9fafb')">
        <div style="font-weight:700;font-size:13px;color:#374151;margin-bottom:8px">NKAIZEN Managed Payout</div>
        <ul style="font-size:12px;color:#374151;padding-left:16px;margin:0;line-height:1.9">
          <li>NKAIZEN handles disbursement</li><li>No RazorpayX account needed</li>
          <li>Best for digital payroll beginners</li>
        </ul>
      </div>
    </div>

    <form [formGroup]="form" (ngSubmit)="submit()">
      <div *ngIf="mode==='own_razorpayx'" style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;padding:14px;margin-bottom:16px">
        <div style="font-size:12px;font-weight:600;color:#111;margin-bottom:10px">RazorpayX API Keys</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Key ID *</label>
            <input formControlName="razorpayxKeyId" placeholder="rzp_live_..." style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px"></div>
          <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Key Secret *</label>
            <input formControlName="razorpayxKeySecret" type="password" placeholder="Your secret key" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px"></div>
        </div>
      </div>

      <div style="background:#fff;border:1px solid #e5e7eb;border-radius:8px;padding:14px;margin-bottom:16px">
        <div style="font-size:12px;font-weight:600;color:#111;margin-bottom:10px">Company Bank Account</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Account Holder Name</label>
            <input formControlName="accountHolderName" placeholder="SecureGuard Pvt Ltd" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px"></div>
          <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Account Number</label>
            <input formControlName="accountNumber" placeholder="000123456789" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px"></div>
          <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">IFSC Code</label>
            <input formControlName="ifscCode" placeholder="HDFC0001234" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px"></div>
          <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Bank Name</label>
            <input formControlName="bankName" placeholder="HDFC Bank" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px"></div>
        </div>
      </div>

      <div *ngIf="error" style="color:#dc2626;font-size:12px;margin-bottom:12px">{{error}}</div>
      <div style="display:flex;justify-content:space-between">
        <button type="button" (click)="back()" style="background:#fff;color:#374151;border:1px solid #d1d5db;padding:9px 20px;border-radius:6px;font-size:13px;cursor:pointer">← Back</button>
        <button type="submit" [disabled]="loading" style="background:#1e5fa8;color:#fff;border:none;padding:9px 28px;border-radius:6px;font-weight:600;font-size:13px;cursor:pointer">Save & Continue →</button>
      </div>
    </form>
  `
})
export class Step4BankComponent {
  mode = 'own_razorpayx';
  form: FormGroup;
  loading = false;
  error = '';

  constructor(private fb: FormBuilder, private svc: OnboardingService, private router: Router) {
    this.form = this.fb.group({
      razorpayxKeyId: [''], razorpayxKeySecret: [''],
      accountHolderName: [''], accountNumber: [''], ifscCode: [''], bankName: ['']
    });
  }

  back() { this.router.navigate(['/register/sites']); }

  submit() {
    this.loading = true;
    const v = this.form.value;
    const payload: any = {
      mode: this.mode,
      bankAccount: { accountHolderName: v.accountHolderName, accountNumber: v.accountNumber, ifscCode: v.ifscCode, bankName: v.bankName }
    };
    if (this.mode === 'own_razorpayx') {
      payload.razorpayxKeyId = v.razorpayxKeyId;
      payload.razorpayxKeySecret = v.razorpayxKeySecret;
    }
    this.svc.saveStep(4, payload).subscribe({
      next: () => this.router.navigate(['/register/plan']),
      error: (e: any) => { this.error = e.error?.error || 'Save failed'; this.loading = false; }
    });
  }
}
