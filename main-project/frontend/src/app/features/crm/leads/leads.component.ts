/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { CrmService } from '@core/services/crm.service';
import { NotificationService } from '../../../core/services/notification.service';
import { SharedModule } from '@shared/shared.module';

@Component({
  selector: 'nk-crm-leads',
  standalone: true,
  imports: [SharedModule],
  template: `
    <!-- eslint-disable @angular-eslint/template/label-has-associated-control, @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <div class="page animate-fade-in">
      <header class="page-header">
        <div class="header-main">
          <h1 class="sec-title">Leads Management</h1>
          <p class="sec-sub">Track and manage all inbound and outbound sales leads.</p>
        </div>
        <div class="header-actions">
          <button class="btn-enterprise" (click)="openAddModal()">
            <span class="material-icons-outlined">person_add</span>
            New Lead
          </button>
        </div>
      </header>

      <div class="toolbar">
        <div class="tabs">
          <button *ngFor="let tab of tabs" class="tab" [class.active]="activeTab === tab" (click)="setTab(tab)">
            {{ tab }}
          </button>
        </div>
        <div class="search-box">
          <span class="material-icons-outlined search-icon">search</span>
          <input [(ngModel)]="search" (input)="onSearch()" placeholder="Search company, contact…" class="search-input">
        </div>
      </div>

      <div class="card">
        <nk-data-table
          [columns]="columns"
          [data]="leads"
          [currentPage]="page"
          [totalPages]="totalPages"
          (pageChange)="onPageChange($event)"
          (rowClick)="onRowClick($event)">
        </nk-data-table>
      </div>

      <!-- Add Lead Modal -->
      <div class="modal-overlay" *ngIf="showModal" (click)="closeModal()">
        <div class="modal-container" (click)="$event.stopPropagation()">
          <header class="modal-header">
            <h2>Create New Lead</h2>
            <button class="close-x" (click)="closeModal()">&times;</button>
          </header>
          <div class="modal-body">
            <div class="form-grid">
              <div class="form-group">
                <label>Company Name *</label>
                <input type="text" [(ngModel)]="newLead.companyName" placeholder="Prospect company">
              </div>
              <div class="form-group">
                <label>Contact Person *</label>
                <input type="text" [(ngModel)]="newLead.contactName" placeholder="Decision maker">
              </div>
              <div class="form-group">
                <label>Phone</label>
                <input type="text" [(ngModel)]="newLead.contactPhone" placeholder="+91 98765 43210">
              </div>
              <div class="form-group">
                <label>Email</label>
                <input type="email" [(ngModel)]="newLead.contactEmail" placeholder="contact@company.com">
              </div>
              <div class="form-group">
                <label>Division</label>
                <select [(ngModel)]="newLead.division">
                  <option value="NonIT">Non-IT (Security / Facility)</option>
                  <option value="IT">IT Services</option>
                </select>
              </div>
              <div class="form-group">
                <label>Sector</label>
                <select [(ngModel)]="newLead.sector">
                  <option value="Security">Security</option>
                  <option value="Facility">Facility Management</option>
                  <option value="Transport">Transport</option>
                  <option value="Software">Software Development</option>
                  <option value="ITES">ITES / BPO</option>
                </select>
              </div>
              <div class="form-group">
                <label>Service Type</label>
                <input type="text" [(ngModel)]="newLead.serviceType" placeholder="e.g. Guarding, Staffing">
              </div>
              <div class="form-group">
                <label>Estimated Value (₹)</label>
                <input type="number" [(ngModel)]="newLead.estimatedValue" placeholder="0">
              </div>
              <div class="form-group">
                <label>Pipeline Stage</label>
                <select [(ngModel)]="newLead.stage">
                  <option value="prospecting">Prospecting</option>
                  <option value="qualification">Qualification</option>
                  <option value="proposal">Proposal Sent</option>
                  <option value="negotiation">Negotiation</option>
                  <option value="won">Won</option>
                </select>
              </div>
              <div class="form-group">
                <label>Assigned To</label>
                <input type="text" [(ngModel)]="newLead.assignedTo" placeholder="Sales rep name">
              </div>
            </div>
          </div>
          <footer class="modal-footer">
            <button class="btn-ghost" (click)="closeModal()">Cancel</button>
            <div class="spacer"></div>
            <button class="btn-enterprise" [disabled]="saving" (click)="saveLead()">
              {{ saving ? 'Saving…' : 'Create Lead' }}
            </button>
          </footer>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page { padding: 24px; }
    .page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; }

    .toolbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; gap: 16px; flex-wrap: wrap; }

    .tabs { display: flex; gap: 4px; background: var(--surface2, #f3f4f6); padding: 4px; border-radius: 8px; }
    .tab { padding: 7px 18px; font-size: 13px; font-weight: 600; color: var(--text2, #6b7280); border-radius: 6px; cursor: pointer; border: none; background: transparent; transition: 0.2s; }
    .tab.active { background: #fff; color: var(--brand-primary, #2D2580); box-shadow: 0 1px 3px rgba(0,0,0,0.1); }

    .search-box { display: flex; align-items: center; gap: 8px; background: #fff; border: 1px solid var(--border, #e5e7eb); border-radius: 8px; padding: 8px 14px; min-width: 260px; }
    .search-icon { font-size: 18px; color: var(--text3, #9ca3af); }
    .search-input { border: none; outline: none; font-size: 13px; width: 100%; background: transparent; color: var(--text, #111); }

    .card { background: var(--surface, #fff); border: 1px solid var(--border, #e5e7eb); border-radius: 12px; padding: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.05); }

    .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.45); z-index: 1000; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(4px); }
    .modal-container { background: #fff; width: 760px; max-width: 95vw; border-radius: 16px; overflow: hidden; animation: zoomIn 0.2s ease-out; box-shadow: 0 20px 60px rgba(0,0,0,0.2); }
    @keyframes zoomIn { from { transform: scale(0.95); opacity: 0; } to { transform: scale(1); opacity: 1; } }
    .modal-header { padding: 22px 28px; border-bottom: 1px solid var(--border, #e5e7eb); display: flex; justify-content: space-between; align-items: center; background: var(--surface2, #f9fafb); }
    .modal-header h2 { margin: 0; font-size: 18px; font-weight: 800; color: var(--brand-primary, #2D2580); }
    .modal-body { padding: 28px; max-height: 65vh; overflow-y: auto; }
    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
    .form-group label { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: var(--text2, #6b7280); display: block; margin-bottom: 6px; }
    .form-group input, .form-group select { width: 100%; padding: 10px 12px; border: 1px solid var(--border, #d1d5db); border-radius: 8px; font-size: 13px; background: var(--surface2, #f9fafb); outline: none; box-sizing: border-box; }
    .form-group input:focus, .form-group select:focus { border-color: var(--brand-primary, #2D2580); background: #fff; }
    .modal-footer { padding: 18px 28px; border-top: 1px solid var(--border, #e5e7eb); display: flex; align-items: center; background: var(--surface2, #f9fafb); }
    .spacer { flex: 1; }
    .btn-ghost { background: transparent; border: 1px solid var(--border, #d1d5db); color: var(--text2, #6b7280); padding: 10px 20px; border-radius: 8px; font-weight: 600; cursor: pointer; font-size: 13px; }
    .close-x { background: none; border: none; font-size: 26px; cursor: pointer; color: var(--text3, #9ca3af); line-height: 1; }
  `]
})
export class LeadsComponent implements OnInit {
  tabs = ['All', 'IT', 'NonIT'];
  activeTab = 'All';
  search = '';
  leads: any[] = [];
  page = 1;
  totalPages = 1;
  showModal = false;
  saving = false;
  newLead: any = { division: 'NonIT', sector: 'Security', stage: 'prospecting' };

  columns = [
    { key: 'companyName',    label: 'Company',     type: 'text' as const },
    { key: 'contactName',    label: 'Contact',      type: 'text' as const },
    { key: 'sector',         label: 'Sector',       type: 'chip' as const },
    { key: 'division',       label: 'Division',     type: 'chip' as const },
    { key: 'stage',          label: 'Stage',        type: 'chip' as const },
    { key: 'estimatedValue', label: 'Est. Value',   type: 'currency' as const },
    { key: 'assignedTo',     label: 'Assigned To',  type: 'text' as const },
    { key: 'status',         label: 'Status',       type: 'chip' as const }
  ];

  constructor(private crmService: CrmService, private notify: NotificationService) {}

  ngOnInit() { this.load(); }

  load() {
    const params: any = { page: this.page, limit: 25 };
    if (this.activeTab !== 'All') params.division = this.activeTab;
    if (this.search.trim()) params.search = this.search.trim();
    this.crmService.getLeads(params).subscribe({
      next: d => { this.leads = d.leads || []; this.totalPages = d.pages || 1; },
      error: err => this.notify.error('Failed to load leads', err.error?.error || 'Server error')
    });
  }

  setTab(tab: string) { this.activeTab = tab; this.page = 1; this.load(); }
  onSearch() { this.page = 1; this.load(); }
  onPageChange(p: number) { this.page = p; this.load(); }
  openAddModal() {
    this.newLead = { division: 'NonIT', sector: 'Security', stage: 'prospecting', status: 'active' };
    this.showModal = true;
  }
  closeModal() { this.showModal = false; this.saving = false; }

  saveLead() {
    if (!this.newLead.companyName?.trim()) { this.notify.warning('Required', 'Company Name is required'); return; }
    if (!this.newLead.contactName?.trim()) { this.notify.warning('Required', 'Contact Person is required'); return; }
    this.saving = true;
    this.crmService.createLead(this.newLead).subscribe({
      next: () => {
        this.notify.success('Lead Created', `${this.newLead.companyName} added to pipeline`);
        this.load();
        this.closeModal();
      },
      error: err => {
        const msg = err.error?.errors ? err.error.errors.map((e: any) => e.msg).join(', ') : (err.error?.error || 'Save failed');
        this.notify.error('Error', msg);
        this.saving = false;
      }
    });
  }

  onRowClick(_row: any) {
    this.notify.info('Lead Detail', 'Click the Pipeline tab to manage this lead through stages');
  }
}
