/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { SharedModule } from '@shared/shared.module';
import { OperationsService } from '@core/services/operations.service';
import { NotificationService } from '@core/services/notification.service';
import { CrmService } from '@core/services/crm.service';

@Component({
  selector: 'nk-sites',
  standalone: true,
  imports: [SharedModule],
  template: `
    <!-- eslint-disable @angular-eslint/template/label-has-associated-control, @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <div class="sites-container animate-fade-in">
      <header class="page-header">
        <div class="header-main">
          <h1>Site Management</h1>
          <p>Operations / Service Delivery Locations</p>
        </div>
        <div class="header-actions">
          <button class="btn-primary" (click)="openAddModal()">
            <span class="material-icons-outlined">add_location</span>
            Add New Site
          </button>
        </div>
      </header>

      <div class="card">
        <div class="card-header">
          <h3>Active Project Sites</h3>
          <div class="export-actions">
            <button class="btn-outline-sm" (click)="downloadReport('excel')">
              <span class="material-icons-outlined">table_view</span> Export XLS
            </button>
            <button class="btn-outline-sm" (click)="downloadReport('pdf')">
              <span class="material-icons-outlined">picture_as_pdf</span> Export PDF
            </button>
          </div>
        </div>
        <div class="table-responsive">
          <table class="premium-table">
            <thead>
              <tr>
                <th>Site ID</th>
                <th>Site Name</th>
                <th>Division / Sector</th>
                <th>Strength</th>
                <th>Status</th>
                <th class="text-center">Action Catalogue</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let s of sites">
                <td class="id-cell">{{s.siteCode}}</td>
                <td><strong>{{s.siteName}}</strong><br><small>{{s.city}}, {{s.state}}</small></td>
                <td>{{s.division}} / {{s.sector}}</td>
                <td>{{s.deployedStrength}} / {{s.sanctionedStrength}}</td>
                <td><span class="badge" [class.badge-success]="s.status === 'active'">{{s.status}}</span></td>
                <td>
                  <div class="action-catalogue">
                    <button class="action-item view" (click)="viewSite(s)" title="View Site Details">
                      <span class="material-icons-outlined">visibility</span>
                      <span>View</span>
                    </button>
                    <button class="action-item edit" (click)="editSite(s)" title="Edit Site Config">
                      <span class="material-icons-outlined">edit</span>
                      <span>Edit</span>
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>      <!-- Add Site Modal -->      <div class="modal-overlay" *ngIf="showAddModal" (click)="closeModal()">
        <div class="modal-container" (click)="$event.stopPropagation()">
           <header class="modal-header">
              <h2>{{isEditing ? 'Edit' : 'Create New'}} Site</h2>
              <button class="close-btn" (click)="closeModal()">&times;</button>
           </header>
           <div class="modal-body">
              <div class="form-grid">                <div class="form-group full-width">
                   <label>Site Name<span class="required">*</span></label>
                   <input type="text" [(ngModel)]="newSite.siteName" placeholder="e.g. Amazon Warehouse - HYD1">
                </div>                <div class="form-group">
                   <label>Division<span class="required">*</span></label>
                   <select [(ngModel)]="newSite.division">
                      <option value="NonIT">Non-IT</option>
                      <option value="IT">IT Services</option>
                   </select>
                </div>                <div class="form-group">
                   <label>Sector<span class="required">*</span></label>
                   <select [(ngModel)]="newSite.sector">
                      <option value="Security">Security</option>
                      <option value="Facility">Facility</option>
                      <option value="Transport">Transport</option>
                      <option value="ITES">ITES / Staffing</option>
                   </select>
                </div>                <div class="form-group">
                   <label>Linked Account</label>
                   <select [(ngModel)]="newSite.accountId">
                      <option value="">--No Account--</option>
                      <option *ngFor="let acc of accounts" [value]="acc._id">{{acc.companyName}}</option>
                   </select>
                </div>                <div class="form-group">
                   <label>Sanctioned Strength</label>
                   <input type="number" [(ngModel)]="newSite.sanctionedStrength">
                </div>                <div class="form-group">
                   <label>City</label>
                   <input type="text" [(ngModel)]="newSite.city">
                </div>                <div class="form-group">
                   <label>State</label>
                   <input type="text" [(ngModel)]="newSite.state">
                </div>
              </div>
           </div>
           <footer class="modal-footer">
              <button class="btn-outline" (click)="closeModal()">Cancel</button>
              <button class="btn-primary" (click)="saveSite()">{{isEditing ? 'Update' : 'Create'}} Site</button>
           </footer>
        </div>
      </div>      <!-- Detail Side Drawer -->      <div class="drawer-overlay" *ngIf="selectedSite" (click)="selectedSite = null">
        <div class="drawer-content" (click)="$event.stopPropagation()">
          <header class="drawer-header">
            <div class="site-profile-header">
              <div class="site-icon"><span class="material-icons-outlined">business</span></div>
              <div>
                <h2>{{selectedSite.siteName}}</h2>
                <p>{{selectedSite.siteCode}} • {{selectedSite.city}}</p>
              </div>
            </div>
            <button class="close-btn" (click)="selectedSite = null">&times;</button>
          </header>
          <div class="drawer-body">
             <div class="info-section">
                <h3>Management</h3>                <div class="info-grid">                  <div class="info-item"><label>Status</label><span>{{selectedSite.status}}</span></div>                  <div class="info-item"><label>Total Workforce</label><span>{{selectedSite.deployedStrength}} / {{selectedSite.sanctionedStrength}}</span></div>                  <div class="info-item"><label>Division</label><span>{{selectedSite.division}}</span></div>
                  <div class="info-item"><label>Sector</label><span>{{selectedSite.sector}}</span></div>
                </div>
             </div>
          </div>
          <footer class="drawer-footer">
            <button class="btn-primary" (click)="editSite(selectedSite)">Configure Site</button>
          </footer>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host { --primary: #fbbf24; --primary-dark: #d97706; --bg-gray: #f9fafb; --text-main: #1f2937; --text-light: #6b7280; }
    .sites-container { padding: 30px; background: var(--bg-gray); min-height: 100vh; font-family: 'Outfit', sans-serif; }
    .page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px; }
    .header-main h1 { font-size: 28px; font-weight: 800; color: var(--text-main); margin: 0; }
    .header-main p { color: var(--text-light); margin: 5px 0 0; font-size: 14px; }
    
    .btn-primary { background: var(--primary); color: #000; border: none; padding: 12px 24px; border-radius: 8px; font-weight: 700; display: flex; align-items: center; gap: 8px; cursor: pointer; }
    .card { background: #fff; border-radius: 12px; border: 1px solid #e5e7eb; box-shadow: 0 1px 3px rgba(0,0,0,0.1); overflow: hidden; }
    .card-header { padding: 20px 24px; border-bottom: 1px solid #e5e7eb; display: flex; justify-content: space-between; align-items: center; }
    
    .premium-table { width: 100%; border-collapse: collapse; }
    .premium-table th { background: #f9fafb; padding: 16px 24px; text-align: left; font-size: 12px; font-weight: 700; color: var(--text-light); text-transform: uppercase; border-bottom: 1px solid #e5e7eb; }
    .premium-table td { padding: 16px 24px; border-bottom: 1px solid #f3f4f6; font-size: 14px; color: var(--text-main); }
    
    .action-catalogue { display: flex; gap: 8px; justify-content: center; }
    .action-item { display: flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 6px; border: 1px solid #e5e7eb; background: #fff; cursor: pointer; transition: 0.2s; font-size: 11px; font-weight: 700; color: #4b5563; }
    .action-item .material-icons-outlined { font-size: 14px; }
    .action-item.view:hover { border-color: #2D2580; color: #2D2580; background: #eeedfe; }
    .action-item.edit:hover { border-color: #fbbf24; color: #d97706; background: #fffbeb; }

    .export-actions { display: flex; gap: 10px; }
    .btn-outline-sm { display: flex; align-items: center; gap: 4px; padding: 8px 12px; border-radius: 8px; border: 1px solid #d1d5db; background: #fff; font-size: 12px; font-weight: 700; cursor: pointer; }

    .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 1000; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(4px); }
    .modal-container { background: #fff; width: 600px; border-radius: 16px; overflow: hidden; }
    .modal-header { padding: 20px 24px; border-bottom: 1px solid #e5e7eb; display: flex; justify-content: space-between; align-items: center; }
    .modal-body { padding: 24px; }
    .modal-footer { padding: 20px 24px; border-top: 1px solid #e5e7eb; display: flex; justify-content: flex-end; gap: 12px; }
    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
    .form-group label { display: block; font-size: 13px; font-weight: 700; margin-bottom: 6px; }
    .form-group input, .form-group select { width: 100%; padding: 10px; border: 1px solid #d1d5db; border-radius: 8px; }
    .full-width { grid-column: 1 / -1; }
    .required { color: #ef4444; }

    .drawer-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.3); z-index: 1100; display: flex; justify-content: flex-end; backdrop-filter: blur(2px); }
    .drawer-content { width: 450px; height: 100%; background: #fff; box-shadow: -10px 0 30px rgba(0,0,0,0.1); display: flex; flex-direction: column; animation: slideIn 0.3s ease-out; }
    @keyframes slideIn { from { transform: translateX(100%); } to { transform: translateX(0); } }
    .drawer-header { padding: 30px; border-bottom: 1px solid #f3f4f6; display: flex; justify-content: space-between; align-items: flex-start; }
    .site-profile-header { display: flex; gap: 16px; align-items: center; }
    .site-icon { width: 50px; height: 50px; background: #f3f4f6; color: #4b5563; border-radius: 12px; display: flex; align-items: center; justify-content: center; }
    .drawer-body { padding: 30px; flex: 1; }
    .info-section h3 { font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; color: #9ca3af; margin-bottom: 15px; }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
    .info-item label { display: block; font-size: 11px; color: #6b7280; margin-bottom: 4px; }
    .info-item span { font-size: 14px; font-weight: 700; color: #111827; }
    .drawer-footer { padding: 20px 30px; border-top: 1px solid #f3f4f6; display: flex; gap: 12px; }
    .btn-outline { padding: 12px 24px; border-radius: 8px; border: 1px solid #d1d5db; background: #fff; font-weight: 700; cursor: pointer; }

    .id-cell { font-family: 'JetBrains Mono', monospace; font-weight: 600; color: #3b82f6; }
    .badge { padding: 4px 10px; border-radius: 20px; font-size: 11px; font-weight: 700; text-transform: uppercase; background: #f3f4f6; color: #4b5563; }
    .badge-success { background: #dcfce7; color: #166534; }
    .animate-fade-in { animation: fadeIn 0.4s ease-out; }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    .text-center { text-align: center; }
    .close-btn { background: none; border: none; font-size: 28px; cursor: pointer; color: #9ca3af; }
  `]
})
export class SitesComponent implements OnInit {
  sites: any[] = [];
  accounts: any[] = [];
  selectedSite: any = null;
  showAddModal = false;
  isEditing = false;
  newSite: any = {};

  constructor(
    private ops: OperationsService,
    private crm: CrmService,
    private notify: NotificationService
  ) {}

  ngOnInit() {
    this.loadSites();
    this.loadAccounts();
  }

  loadSites() {
    this.ops.getSites().subscribe({
      next: res => this.sites = res.sites || [],
      error: () => this.notify.error('Error', 'Failed to load sites')
    });
  }

  loadAccounts() {
    this.crm.getAccounts().subscribe(res => this.accounts = res.accounts || []);
  }

  openAddModal() {
    this.isEditing = false;
    this.newSite = {
      division: 'NonIT',
      sector: 'Security',
      status: 'active',
      sanctionedStrength: 0,
      accountId: ''
    };
    this.showAddModal = true;
  }

  closeModal() { this.showAddModal = false; }

  saveSite() {
    if (!this.newSite.siteName || !this.newSite.division || !this.newSite.sector) {
      this.notify.warning('Validation', 'Please fill all required fields');
      return;
    }

    const obs = this.isEditing ?
      this.ops.updateSite(this.newSite._id, this.newSite) :
      this.ops.createSite(this.newSite);

    obs.subscribe({
      next: () => {
        this.notify.success(this.isEditing ? 'Site Updated' : 'Site Created');
        this.loadSites();
        this.closeModal();
      },
      error: err => this.notify.error('Error', err.error?.error || 'Failed to save site')
    });
  }

  viewSite(site: any) { this.selectedSite = site; }
  editSite(site: any) {
    this.isEditing = true;
    this.newSite = JSON.parse(JSON.stringify(site));
    this.showAddModal = true;
  }
  
  downloadReport(_format: string) { /* ... */ }
}

