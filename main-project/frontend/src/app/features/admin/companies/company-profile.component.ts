import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AdminService } from '../../../core/services/admin.service';

@Component({
  selector: 'app-company-profile',
  imports: [CommonModule],
  template: `
    <div style="padding:24px" *ngIf="company">
      <button (click)="router.navigate(['/admin/companies'])" style="background:none;border:none;color:#1e5fa8;font-size:13px;cursor:pointer;margin-bottom:16px">← All Companies</button>

      <div style="display:flex;align-items:center;gap:14px;margin-bottom:16px">
        <div style="width:48px;height:48px;border-radius:10px;background:#534ab7;color:#fff;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:800">
          {{company.name?.charAt(0)}}
        </div>
        <div>
          <div style="font-size:20px;font-weight:800;color:#111">{{company.name}}</div>
          <div style="font-size:12px;color:#6b7280">{{company.orgId}} · {{company.companyType}}</div>
        </div>
        <div style="margin-left:auto;display:flex;gap:8px;align-items:center">
          <span *ngIf="company.onboarding?.status === 'setup'"
            style="background:#fee2e2;color:#991b1b;padding:4px 12px;border-radius:10px;font-size:12px;font-weight:600">
            Setup — Step {{company.onboarding?.currentStep}} of 5
          </span>
          <button *ngIf="company.onboarding?.status === 'setup'" (click)="sendResumeLink()"
            style="padding:7px 14px;background:#1e5fa8;color:#fff;border:none;border-radius:6px;font-size:12px;cursor:pointer">
            Send Resume Link
          </button>
        </div>
      </div>

      <div *ngIf="company.onboarding?.status === 'setup'"
        style="background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:10px 16px;margin-bottom:16px;display:flex;align-items:center;gap:12px;font-size:12px;color:#92400e">
        <span style="font-weight:600">Onboarding:</span>
        <div style="flex:1;background:#fde68a;border-radius:4px;height:6px">
          <div [style]="'width:' + ((company.onboarding?.completedSteps?.length || 0) / 5 * 100) + '%;background:#f59e0b;border-radius:4px;height:6px'"></div>
        </div>
        <span>{{company.onboarding?.completedSteps?.length || 0}} of 5 steps complete</span>
      </div>

      <div style="display:flex;border-bottom:1px solid #e5e7eb;margin-bottom:20px">
        <div *ngFor="let t of tabs" (click)="activeTab=t.key"
          [style]="'padding:9px 16px;font-size:13px;cursor:pointer;border-bottom:2px solid ' + (activeTab===t.key ? '#1e5fa8' : 'transparent') + ';color:' + (activeTab===t.key ? '#1e5fa8' : '#6b7280') + ';font-weight:' + (activeTab===t.key ? '600' : '400')">
          {{t.label}}
        </div>
      </div>

      <div *ngIf="activeTab === 'overview'">
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px">
          <div *ngFor="let f of overviewFields()" style="background:#f9fafb;border-radius:8px;padding:12px">
            <div style="font-size:10px;color:#6b7280;font-weight:600;margin-bottom:3px">{{f.label}}</div>
            <div style="font-weight:700;font-size:13px" [style.color]="f.color || '#111'">{{f.value || '—'}}</div>
          </div>
        </div>
      </div>

      <div *ngIf="activeTab === 'sites'">
        <div *ngFor="let s of company.sites" style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;padding:12px;margin-bottom:8px">
          <div style="font-weight:700;font-size:13px">{{s.siteName}}</div>
          <div style="font-size:12px;color:#6b7280;margin-top:2px">{{s.sector}} · {{s.division}} · {{s.city}}, {{s.state}}</div>
        </div>
        <div *ngIf="!company.sites?.length" style="font-size:13px;color:#9ca3af">No sites added yet.</div>
      </div>

      <div *ngIf="activeTab === 'payout'">
        <div style="background:#f9fafb;border-radius:8px;padding:16px">
          <div style="font-size:13px;font-weight:600;margin-bottom:8px">Payout Mode</div>
          <div style="font-size:13px;color:#374151">{{company.payoutConfig?.mode === 'own_razorpayx' ? 'Own RazorpayX Account' : 'NKAIZEN Managed'}}</div>
          <div *ngIf="company.payoutConfig?.bankAccount?.accountHolderName" style="margin-top:12px">
            <div style="font-size:12px;font-weight:600;margin-bottom:4px;color:#374151">Bank Account</div>
            <div style="font-size:12px;color:#6b7280">{{company.payoutConfig.bankAccount.accountHolderName}} — {{company.payoutConfig.bankAccount.bankName}}</div>
            <div style="font-size:12px;color:#6b7280">IFSC: {{company.payoutConfig.bankAccount.ifscCode}}</div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class CompanyProfileComponent implements OnInit {
  company: any = null;
  activeTab = 'overview';
  tabs = [
    { key: 'overview', label: 'Overview' }, { key: 'sites', label: 'Sites' },
    { key: 'payout', label: 'Payout' }
  ];

  constructor(private route: ActivatedRoute, public router: Router, private svc: AdminService) {}

  ngOnInit() {
    const orgId = this.route.snapshot.paramMap.get('orgId')!;
    this.svc.getCompany(orgId).subscribe({ next: (r: any) => { this.company = r.company; } });
  }

  sendResumeLink() {
    this.svc.sendResumeLink(this.company.orgId).subscribe({
      next: () => alert('Resume link sent to company admin email')
    });
  }

  overviewFields() {
    const c = this.company;
    return [
      { label: 'GST', value: c.gstNumber },
      { label: 'COMPANY TYPE', value: c.companyType?.replace('_', ' ').toUpperCase() },
      { label: 'PLAN', value: c.subscription?.plan },
      { label: 'EMPLOYEES', value: c.employeesCount },
      { label: 'PAYOUT MODE', value: c.payoutConfig?.mode === 'own_razorpayx' ? 'Own RazorpayX' : !c.payoutConfig?.bankAccount?.accountNumber ? 'Not configured' : 'NKAIZEN Managed', color: !c.payoutConfig?.bankAccount?.accountNumber ? '#d97706' : '#111' },
      { label: 'ADMIN EMAIL', value: c.contact?.email }
    ];
  }
}
