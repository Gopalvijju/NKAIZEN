/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { ApiService } from '@core/services/api.service';
import { NotificationService } from '../../../core/services/notification.service';
import { SharedModule } from '@shared/shared.module';

@Component({
  selector: 'nk-sso-settings',
  standalone: true,
  imports: [SharedModule],
  template: `
    <!-- eslint-disable @angular-eslint/template/label-has-associated-control, @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <div class="page animate-fade-in">
      <header class="page-header">
        <div>
          <h1 class="sec-title">Azure AD / SSO Settings</h1>
          <p class="sec-sub">Configure Single Sign-On with Azure Active Directory for your organisation.</p>
        </div>
        <div class="header-actions">
          <span class="status-badge" [class.active]="cfg.enabled">
            {{ cfg.enabled ? '✅ SSO Active' : '⭕ SSO Disabled' }}
          </span>
        </div>
      </header>

      <div class="layout">

        <!-- LEFT — SSO Config -->
        <div class="col">
          <div class="card">
            <div class="section-title">
              <span class="material-icons-outlined">security</span>
              Azure AD Configuration
            </div>

            <div class="toggle-row">
              <label>Enable SSO Login</label>
              <label class="switch">
                <input type="checkbox" [(ngModel)]="cfg.enabled">
                <span class="slider"></span>
              </label>
            </div>

            <div class="form-group">
              <label>Tenant / Issuer URL</label>
              <input [(ngModel)]="cfg.issuerUrl" placeholder="https://login.microsoftonline.com/{tenant-id}/v2.0">
              <div class="hint">Find in Azure AD → App Registrations → Endpoints</div>
            </div>
            <div class="form-group">
              <label>Client (Application) ID</label>
              <input [(ngModel)]="cfg.clientId" placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx">
            </div>
            <div class="form-group">
              <label>Client Secret</label>
              <input type="password" [(ngModel)]="cfg.clientSecret" placeholder="Leave blank to keep existing secret">
              <div class="hint">Azure AD → App Registrations → Certificates &amp; Secrets</div>
            </div>
            <div class="form-group">
              <label>Redirect URI</label>
              <input [(ngModel)]="cfg.redirectUri" placeholder="https://api.yourdomain.com/api/v1/sso/callback">
              <div class="hint">Must match exactly what's registered in Azure AD</div>
            </div>

            <button class="btn-enterprise" (click)="save()" [disabled]="saving">
              {{ saving ? 'Saving…' : 'Save SSO Configuration' }}
            </button>
          </div>

          <!-- Role Mappings -->
          <div class="card mt-3">
            <div class="section-title">
              <span class="material-icons-outlined">manage_accounts</span>
              Azure Group → NKAIZEN Role Mapping
            </div>
            <div class="hint mb-2">Map Azure AD security groups to NKAIZEN roles. Users in these groups get the mapped role on login.</div>

            <div class="mapping-row" *ngFor="let m of roleMappings; let i = index">
              <input [(ngModel)]="m.azureGroup" placeholder="Azure Group Name" class="map-input">
              <span class="arrow">→</span>
              <select [(ngModel)]="m.nkaizenRole" class="map-select">
                <option value="super_admin">Super Admin</option>
                <option value="admin">Admin</option>
                <option value="hr_mgr">HR Manager</option>
                <option value="sales_mgr">Sales Manager</option>
                <option value="finance_mgr">Finance Manager</option>
                <option value="ops_mgr">Operations Manager</option>
                <option value="employee">Employee</option>
              </select>
              <button class="remove-btn" (click)="removeMapping(i)">✕</button>
            </div>

            <button class="btn-ghost mt-2" (click)="addMapping()">+ Add Mapping</button>
          </div>
        </div>

        <!-- RIGHT — SCIM + Status -->
        <div class="col">
          <div class="card">
            <div class="section-title">
              <span class="material-icons-outlined">sync_alt</span>
              SCIM v2 Auto-Provisioning
            </div>
            <div class="hint mb-3">Allow Azure AD to automatically create, update, and deactivate employee accounts.</div>

            <div class="toggle-row">
              <label>Enable SCIM Provisioning</label>
              <label class="switch">
                <input type="checkbox" [(ngModel)]="cfg.scimEnabled">
                <span class="slider"></span>
              </label>
            </div>

            <div class="form-group" *ngIf="cfg.scimEnabled">
              <label>Tenant URL (set in Azure AD)</label>
              <div class="copy-row">
                <input [value]="scimTenantUrl" readonly class="readonly-input">
                <button class="copy-btn" (click)="copy(scimTenantUrl)">Copy</button>
              </div>
            </div>

            <div class="form-group" *ngIf="cfg.scimEnabled">
              <label>Secret Token (set in Azure AD)</label>
              <div class="copy-row">
                <input [value]="cfg.scimToken || '(not yet generated)'" readonly class="readonly-input">
                <button class="copy-btn" (click)="copy(cfg.scimToken)">Copy</button>
              </div>
              <button class="btn-ghost mt-2" (click)="rotateScimToken()">↻ Rotate Token</button>
            </div>

            <div class="hint info-box" *ngIf="cfg.scimEnabled">
              In Azure AD: Enterprise Applications → Your App → Provisioning → set Tenant URL and Secret Token above.
            </div>

            <button class="btn-enterprise mt-3" (click)="saveScim()" [disabled]="scimSaving">
              {{ scimSaving ? 'Saving…' : 'Save SCIM Settings' }}
            </button>
          </div>

          <!-- Test Connection -->
          <div class="card mt-3">
            <div class="section-title">
              <span class="material-icons-outlined">wifi_tethering</span>
              Connection Test
            </div>
            <button class="btn-ghost w-100" (click)="testConnection()" [disabled]="testing">
              {{ testing ? 'Testing…' : '🔌 Test Azure AD Connection' }}
            </button>
            <div class="test-result" *ngIf="testResult">
              <div [class]="testResult.ok ? 'result-ok' : 'result-err'">
                {{ testResult.ok ? '✅ ' + testResult.message : '❌ ' + testResult.message }}
              </div>
            </div>

            <div class="guide mt-3">
              <div class="guide-title">Setup Guide</div>
              <ol class="guide-steps">
                <li>Register app in Azure AD Portal</li>
                <li>Add Redirect URI: <code>{{ redirectUriHint }}</code></li>
                <li>Grant API permissions: <code>openid profile email User.Read</code></li>
                <li>Create a Client Secret (copy to field above)</li>
                <li>Enable SSO above and Save</li>
                <li>Enable SCIM if you want auto user provisioning</li>
              </ol>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page { padding: 24px; }
    .page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; }
    .status-badge { padding: 6px 14px; border-radius: 20px; font-size: 13px; font-weight: 700; background: var(--surface2, #f3f4f6); color: var(--text2, #6b7280); border: 1px solid var(--border, #e5e7eb); }
    .status-badge.active { background: #ecfdf5; color: #059669; border-color: #a7f3d0; }

    .layout { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
    .col { display: flex; flex-direction: column; gap: 0; }

    .card { background: var(--surface, #fff); border: 1px solid var(--border, #e5e7eb); border-radius: 12px; padding: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.05); margin-bottom: 16px; }
    .mt-3 { margin-top: 16px; }
    .mt-2 { margin-top: 8px; }
    .mb-2 { margin-bottom: 8px; }

    .section-title { font-size: 14px; font-weight: 700; color: var(--text, #111); margin-bottom: 16px; display: flex; align-items: center; gap: 8px; }
    .section-title .material-icons-outlined { font-size: 18px; color: var(--brand-primary, #1e5fa8); }

    .toggle-row { display: flex; justify-content: space-between; align-items: center; padding: 10px 0; border-bottom: 1px solid var(--border, #f3f4f6); margin-bottom: 16px; font-size: 13px; font-weight: 600; color: var(--text, #111); }
    .switch { position: relative; display: inline-block; width: 44px; height: 24px; }
    .switch input { opacity: 0; width: 0; height: 0; }
    .slider { position: absolute; cursor: pointer; inset: 0; background: #d1d5db; border-radius: 24px; transition: .3s; }
    .slider:before { position: absolute; content: ''; height: 18px; width: 18px; left: 3px; bottom: 3px; background: #fff; border-radius: 50%; transition: .3s; }
    input:checked + .slider { background: var(--brand-primary, #1e5fa8); }
    input:checked + .slider:before { transform: translateX(20px); }

    .form-group { margin-bottom: 14px; }
    .form-group label { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: var(--text2, #6b7280); display: block; margin-bottom: 6px; }
    .form-group input, .form-group select { width: 100%; padding: 10px 12px; border: 1px solid var(--border, #d1d5db); border-radius: 8px; font-size: 13px; background: var(--surface2, #f9fafb); outline: none; box-sizing: border-box; }
    .form-group input:focus { border-color: var(--brand-primary, #1e5fa8); background: #fff; }
    .readonly-input { background: var(--surface2, #f3f4f6) !important; cursor: default; font-family: monospace; font-size: 12px; }
    .hint { font-size: 11px; color: var(--text3, #9ca3af); margin-top: 4px; }
    .info-box { background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 10px 12px; color: #1e40af; margin-top: 12px; }

    .mapping-row { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
    .map-input { flex: 1; padding: 8px 10px; border: 1px solid var(--border, #d1d5db); border-radius: 6px; font-size: 13px; }
    .map-select { flex: 1; padding: 8px 10px; border: 1px solid var(--border, #d1d5db); border-radius: 6px; font-size: 13px; background: var(--surface2, #f9fafb); }
    .arrow { color: var(--text3, #9ca3af); font-weight: 700; }
    .remove-btn { background: #fee2e2; color: #dc2626; border: none; border-radius: 6px; padding: 6px 10px; cursor: pointer; font-size: 12px; }

    .copy-row { display: flex; gap: 8px; }
    .copy-row input { flex: 1; }
    .copy-btn { background: var(--surface2, #f3f4f6); border: 1px solid var(--border, #d1d5db); border-radius: 6px; padding: 8px 14px; font-size: 12px; font-weight: 600; cursor: pointer; white-space: nowrap; }

    .test-result { margin-top: 12px; }
    .result-ok { background: #ecfdf5; color: #059669; padding: 10px 14px; border-radius: 8px; font-size: 13px; font-weight: 600; }
    .result-err { background: #fef2f2; color: #dc2626; padding: 10px 14px; border-radius: 8px; font-size: 13px; font-weight: 600; }

    .guide { border-top: 1px solid var(--border, #f3f4f6); padding-top: 14px; }
    .guide-title { font-size: 12px; font-weight: 700; color: var(--text2, #6b7280); margin-bottom: 8px; }
    .guide-steps { font-size: 12px; color: var(--text2, #6b7280); padding-left: 18px; line-height: 2; margin: 0; }
    .guide-steps code { background: var(--surface2, #f3f4f6); padding: 1px 5px; border-radius: 3px; font-size: 11px; }

    .btn-enterprise { background: var(--brand-primary, #1e5fa8); color: #fff; border: none; padding: 10px 22px; border-radius: 8px; font-weight: 700; font-size: 13px; cursor: pointer; transition: 0.2s; }
    .btn-enterprise:hover:not(:disabled) { opacity: 0.88; }
    .btn-enterprise:disabled { opacity: 0.5; cursor: not-allowed; }
    .btn-ghost { background: transparent; border: 1px solid var(--border, #d1d5db); color: var(--text2, #6b7280); padding: 10px 20px; border-radius: 8px; font-weight: 600; font-size: 13px; cursor: pointer; }
    .w-100 { width: 100%; }
  `]
})
export class SsoSettingsComponent implements OnInit {
  cfg: any = { enabled: false, issuerUrl: '', clientId: '', clientSecret: '', redirectUri: '', scimEnabled: false, scimToken: '' };
  roleMappings: { azureGroup: string; nkaizenRole: string }[] = [];
  saving = false;
  scimSaving = false;
  testing = false;
  testResult: any = null;

  get scimTenantUrl() { return `${window.location.origin.replace('4200', '3000')}/api/v1/scim/v2`; }
  get redirectUriHint() { return `${window.location.origin.replace('4200', '3000')}/api/v1/sso/callback`; }

  constructor(private api: ApiService, private notify: NotificationService) {}

  ngOnInit() {
    this.api.get<any>('/sso/config').subscribe({
      next: d => {
        this.cfg = { ...this.cfg, ...d.config };
        this.roleMappings = Object.entries(d.config?.roleMappings || {}).map(([azureGroup, nkaizenRole]) => ({ azureGroup, nkaizenRole: nkaizenRole as string }));
      },
      error: () => {}
    });
  }

  addMapping() { this.roleMappings.push({ azureGroup: '', nkaizenRole: 'employee' }); }
  removeMapping(i: number) { this.roleMappings.splice(i, 1); }

  copy(text: string) {
    navigator.clipboard?.writeText(text || '');
    this.notify.success('Copied', 'Copied to clipboard');
  }

  rotateScimToken() {
    const token = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
    this.cfg.scimToken = token;
    this.notify.info('Token rotated', 'Save settings to apply the new SCIM token');
  }

  save() {
    this.saving = true;
    const payload: any = {
      enabled:      this.cfg.enabled,
      issuerUrl:    this.cfg.issuerUrl,
      clientId:     this.cfg.clientId,
      redirectUri:  this.cfg.redirectUri,
      scimEnabled:  this.cfg.scimEnabled,
      scimToken:    this.cfg.scimToken,
      roleMappings: Object.fromEntries(this.roleMappings.filter(m => m.azureGroup).map(m => [m.azureGroup, m.nkaizenRole]))
    };
    if (this.cfg.clientSecret) payload.clientSecret = this.cfg.clientSecret;

    this.api.put<any>('/sso/config', payload).subscribe({
      next: () => {
        this.notify.success('Saved', 'SSO configuration updated successfully');
        this.cfg.clientSecret = '';
        this.saving = false;
      },
      error: err => {
        this.notify.error('Save failed', err.error?.error || 'Server error');
        this.saving = false;
      }
    });
  }

  saveScim() {
    this.scimSaving = true;
    this.api.put<any>('/sso/config', {
      scimEnabled: this.cfg.scimEnabled,
      scimToken:   this.cfg.scimToken,
      enabled:     this.cfg.enabled
    }).subscribe({
      next: () => { this.notify.success('SCIM Saved', 'SCIM provisioning settings updated'); this.scimSaving = false; },
      error: err => { this.notify.error('Save failed', err.error?.error || 'Server error'); this.scimSaving = false; }
    });
  }

  testConnection() {
    this.testing = true;
    this.testResult = null;
    this.api.get<any>('/sso/config').subscribe({
      next: d => {
        const ok = !!(d.config?.enabled && d.config?.issuerUrl && d.config?.clientId);
        this.testResult = { ok, message: ok ? 'Configuration looks valid — issuer and client ID present' : 'SSO disabled or missing issuer/clientId' };
        this.testing = false;
      },
      error: () => {
        this.testResult = { ok: false, message: 'Could not reach SSO config endpoint' };
        this.testing = false;
      }
    });
  }
}
