import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { OnboardingService } from '../../../core/services/onboarding.service';

@Component({
  selector: 'app-step3-sites',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div style="font-size:16px;font-weight:700;color:#111;margin-bottom:4px">Project Sites</div>
    <div style="font-size:13px;color:#6b7280;margin-bottom:16px">Add the sites where your staff are deployed. You can add more anytime later.</div>

    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
      <div style="font-size:13px;font-weight:600">Sites added ({{sites.length}})</div>
      <button type="button" (click)="openSlideOver()" style="background:#1e5fa8;color:#fff;border:none;padding:7px 16px;border-radius:6px;font-size:12px;font-weight:600;cursor:pointer">+ Add Site</button>
    </div>

    <div *ngFor="let s of sites; let i = index" style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;padding:12px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:start">
      <div>
        <div style="font-weight:700;font-size:13px">{{s.siteName}}</div>
        <div style="font-size:12px;color:#6b7280;margin-top:2px">{{s.sector}} · {{s.division}} · {{s.city}}, {{s.state}}</div>
        <div *ngIf="s.clientName" style="font-size:12px;color:#6b7280">Client: {{s.clientName}}</div>
      </div>
      <div style="display:flex;gap:10px">
        <span (click)="editSite(i)" style="color:#1e5fa8;cursor:pointer;font-size:12px">Edit</span>
        <span (click)="removeSite(i)" style="color:#dc2626;cursor:pointer;font-size:12px">Remove</span>
      </div>
    </div>

    <div *ngIf="slideOverOpen" style="position:fixed;inset:0;background:rgba(0,0,0,0.3);z-index:100;display:flex;justify-content:flex-end">
      <div style="width:400px;background:#fff;height:100%;padding:24px;overflow-y:auto;box-shadow:-4px 0 24px rgba(0,0,0,0.15)">
        <div style="font-size:15px;font-weight:700;margin-bottom:16px">{{editIndex !== null ? 'Edit Site' : 'Add New Site'}}</div>
        <form [formGroup]="siteForm" (ngSubmit)="saveSite()">
          <div style="margin-bottom:12px"><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Site Name *</label>
            <input formControlName="siteName" placeholder="e.g. Andheri West Gate" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px"></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px">
            <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Type *</label>
              <select formControlName="sector" style="width:100%;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px">
                <option value="Security">Security</option><option value="Facility">Facility</option>
                <option value="IT">IT</option><option value="Transport">Transport</option>
              </select></div>
            <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Division *</label>
              <select formControlName="division" style="width:100%;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px">
                <option value="NonIT">NonIT</option><option value="IT">IT</option>
              </select></div>
            <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">City *</label>
              <input formControlName="city" placeholder="Mumbai" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px"></div>
            <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">State *</label>
              <input formControlName="state" placeholder="Maharashtra" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px"></div>
          </div>
          <details style="margin-bottom:16px">
            <summary style="font-size:12px;color:#1e5fa8;cursor:pointer;margin-bottom:8px">+ Advanced details (optional)</summary>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:8px">
              <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Client Name</label>
                <input formControlName="clientName" placeholder="Oberoi Realty" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px"></div>
              <div><label style="font-size:11px;font-weight:600;color:#374151;display:block;margin-bottom:4px">Sanctioned Strength</label>
                <input formControlName="sanctionedStrength" type="number" placeholder="24" style="width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:6px;padding:8px 10px;font-size:13px"></div>
            </div>
          </details>
          <div style="display:flex;gap:8px">
            <button type="submit" style="flex:1;padding:9px;background:#1e5fa8;color:#fff;border:none;border-radius:6px;font-size:13px;font-weight:600;cursor:pointer">Save Site</button>
            <button type="button" (click)="closeSlideOver()" style="padding:9px 16px;background:#fff;color:#374151;border:1px solid #d1d5db;border-radius:6px;font-size:13px;cursor:pointer">Cancel</button>
          </div>
        </form>
      </div>
    </div>

    <div *ngIf="error" style="color:#dc2626;font-size:12px;margin-bottom:12px">{{error}}</div>
    <div style="font-size:11px;color:#6b7280;margin-bottom:16px">Add at least 1 site to continue.</div>
    <div style="display:flex;justify-content:space-between">
      <button (click)="back()" style="background:#fff;color:#374151;border:1px solid #d1d5db;padding:9px 20px;border-radius:6px;font-size:13px;cursor:pointer">← Back</button>
      <button (click)="submit()" [disabled]="loading || sites.length === 0" style="background:#1e5fa8;color:#fff;border:none;padding:9px 28px;border-radius:6px;font-weight:600;font-size:13px;cursor:pointer">Save & Continue →</button>
    </div>
  `
})
export class Step3SitesComponent {
  sites: any[] = [];
  slideOverOpen = false;
  editIndex: number | null = null;
  siteForm: FormGroup;
  loading = false;
  error = '';

  constructor(private fb: FormBuilder, private svc: OnboardingService, private router: Router) {
    this.siteForm = this.fb.group({
      siteName: ['', Validators.required], sector: ['Security'], division: ['NonIT'],
      city: ['', Validators.required], state: ['', Validators.required],
      clientName: [''], sanctionedStrength: [null]
    });
  }

  openSlideOver(index: number | null = null) {
    this.editIndex = index;
    if (index !== null) this.siteForm.patchValue(this.sites[index]);
    else this.siteForm.reset({ sector: 'Security', division: 'NonIT' });
    this.slideOverOpen = true;
  }

  editSite(i: number) { this.openSlideOver(i); }
  closeSlideOver() { this.slideOverOpen = false; this.editIndex = null; }

  saveSite() {
    if (this.siteForm.invalid) return;
    const site = { ...this.siteForm.value, siteCode: `SITE-${Date.now()}` };
    if (this.editIndex !== null) this.sites[this.editIndex] = site;
    else this.sites.push(site);
    this.closeSlideOver();
  }

  removeSite(i: number) { this.sites.splice(i, 1); }
  back() { this.router.navigate(['/register/company']); }

  submit() {
    if (!this.sites.length) { this.error = 'Add at least one site'; return; }
    this.loading = true;
    this.svc.saveStep(3, { sites: this.sites }).subscribe({
      next: () => this.router.navigate(['/register/bank']),
      error: (e: any) => { this.error = e.error?.error || 'Save failed'; this.loading = false; }
    });
  }
}
