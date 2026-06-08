import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';

@Component({
  selector: 'app-company-list',
  imports: [CommonModule, FormsModule],
  template: `
    <div style="padding:24px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px">
        <div>
          <div style="font-size:20px;font-weight:800;color:#111">Companies</div>
          <div style="font-size:13px;color:#6b7280">{{total}} registered tenants</div>
        </div>
        <button style="background:#1e5fa8;color:#fff;border:none;padding:9px 18px;border-radius:6px;font-weight:600;font-size:13px;cursor:pointer">+ Add Company</button>
      </div>

      <div style="background:#fff;border:1px solid #e5e7eb;border-radius:10px;overflow:hidden">
        <div style="padding:12px 16px;border-bottom:1px solid #e5e7eb;display:flex;gap:10px">
          <input [(ngModel)]="search" (input)="load()" placeholder="Search name, GST, city..."
            style="flex:1;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px">
          <select [(ngModel)]="statusFilter" (change)="load()"
            style="border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px;width:130px">
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="setup">Setup</option>
          </select>
        </div>

        <table style="width:100%;border-collapse:collapse;font-size:13px">
          <thead>
            <tr style="background:#f9fafb">
              <th style="padding:10px 14px;text-align:left;color:#6b7280;font-weight:600;border-bottom:1px solid #e5e7eb">Company</th>
              <th style="padding:10px 8px;text-align:left;color:#6b7280;font-weight:600;border-bottom:1px solid #e5e7eb">Sites</th>
              <th style="padding:10px 8px;text-align:left;color:#6b7280;font-weight:600;border-bottom:1px solid #e5e7eb">Employees</th>
              <th style="padding:10px 8px;text-align:left;color:#6b7280;font-weight:600;border-bottom:1px solid #e5e7eb">Plan</th>
              <th style="padding:10px 8px;text-align:left;color:#6b7280;font-weight:600;border-bottom:1px solid #e5e7eb">Payout</th>
              <th style="padding:10px 8px;text-align:left;color:#6b7280;font-weight:600;border-bottom:1px solid #e5e7eb">Status</th>
              <th style="padding:10px 8px;border-bottom:1px solid #e5e7eb"></th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let c of companies" (click)="open(c.orgId)"
              style="border-bottom:1px solid #f3f4f6;cursor:pointer">
              <td style="padding:10px 14px">
                <div style="font-weight:700">{{c.name}}</div>
                <div style="font-size:11px;color:#9ca3af">{{c.orgId}} · {{c.companyType}}</div>
              </td>
              <td style="padding:10px 8px">{{c.sitesCount}}</td>
              <td style="padding:10px 8px">{{c.employeesCount}}</td>
              <td style="padding:10px 8px">
                <span [style]="'padding:2px 8px;border-radius:10px;font-size:11px;font-weight:600;background:' + planBg(c.subscription?.plan) + ';color:' + planColor(c.subscription?.plan)">
                  {{c.subscription?.plan || 'free'}}
                </span>
              </td>
              <td style="padding:10px 8px">
                <span [style]="'font-size:11px;color:' + (c.payoutConfig?.mode === 'own_razorpayx' ? '#059669' : c.payoutConfig?.bankAccount?.accountNumber ? '#6b7280' : '#d97706')">
                  {{ c.payoutConfig?.mode === 'own_razorpayx' ? 'Own RazorpayX' : c.payoutConfig?.bankAccount?.accountNumber ? 'NKAIZEN managed' : 'Not linked' }}
                </span>
              </td>
              <td style="padding:10px 8px">
                <span [style]="'padding:2px 8px;border-radius:10px;font-size:11px;background:' + statusBg(c.onboarding?.status) + ';color:' + statusColor(c.onboarding?.status)">
                  {{ c.onboarding?.status === 'setup' ? 'Setup (step ' + c.onboarding?.currentStep + ')' : c.subscription?.status || 'active' }}
                </span>
              </td>
              <td style="padding:10px 8px;color:#1e5fa8;font-size:12px">View →</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `
})
export class CompanyListComponent implements OnInit {
  companies: any[] = [];
  total = 0;
  search = '';
  statusFilter = '';

  constructor(private svc: AdminService, private router: Router) {}
  ngOnInit() { this.load(); }

  load() {
    this.svc.getCompanies({ search: this.search, status: this.statusFilter }).subscribe({
      next: (r: any) => { this.companies = r.companies || []; this.total = r.total || 0; },
      error: () => { this.companies = []; this.total = 0; }
    });
  }

  open(orgId: string) { this.router.navigate(['/admin/companies', orgId]); }

  planBg(p: string) { return p === 'premium' ? '#dbeafe' : '#f3f4f6'; }
  planColor(p: string) { return p === 'premium' ? '#1d4ed8' : '#374151'; }
  statusBg(s: string) { return s === 'active' ? '#dcfce7' : s === 'setup' ? '#fee2e2' : '#fef9c3'; }
  statusColor(s: string) { return s === 'active' ? '#166534' : s === 'setup' ? '#991b1b' : '#854d0e'; }
}
