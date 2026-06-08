/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CrmService } from '@core/services/crm.service';
import { NotificationService } from '../../../core/services/notification.service';
import { SharedModule } from '@shared/shared.module';

@Component({
  selector: 'nk-crm-pipeline',
  standalone: true,
  imports: [SharedModule],
  template: `
    <!-- eslint-disable @angular-eslint/template/label-has-associated-control, @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <div class="page animate-fade-in">
      <header class="page-header">
        <div class="header-main">
          <h1 class="sec-title">Unified Sales Pipeline</h1>
          <p class="sec-sub">Track leads, proposals, and won deals across IT and Non-IT sectors.</p>
        </div>
        <div class="header-actions">
          <button class="btn-enterprise" (click)="openAddModal()">
            <span class="material-icons-outlined">add_business</span>
            New Business Lead
          </button>
        </div>
      </header>

      <div class="tabs-container">
        <div class="tabs">
          <button *ngFor="let tab of tabs" class="tab" [class.active]="activeTab === tab" (click)="filterByDivision(tab)">
            {{tab}}
          </button>
        </div>
      </div>

      <div class="card mb-4">
        <nk-pipeline [stages]="pipelineStages"></nk-pipeline>
      </div>

      <div class="card">
        <div class="card-title"><span class="material-icons-outlined">list_alt</span> Active Pipeline Deals</div>
        <div class="table-container">
          <nk-data-table [columns]="columns" [data]="leads" [currentPage]="page" [totalPages]="totalPages" (pageChange)="onPageChange($event)" (rowClick)="onRowClick($event)"></nk-data-table>
        </div>
      </div>      <!-- Add Lead Modal -->      <div class="modal-overlay" *ngIf="showAddLead" (click)="closeModal()">
        <div class="modal-container" (click)="$event.stopPropagation()">
          <header class="modal-header">
            <h2>Create New Business Lead</h2>
            <button class="close-x" (click)="closeModal()">&times;</button>
          </header>
          <div class="modal-body">
            <div class="form-grid">              <div class="form-group">
                <label>Company Name</label>
                <input type="text" [(ngModel)]="newLead.companyName" placeholder="Prospect Name">
              </div>              <div class="form-group">
                <label>Contact Person</label>
                <input type="text" [(ngModel)]="newLead.contactName" placeholder="Key Decision Maker">
              </div>              <div class="form-group">
                <label>Division</label>
                <select [(ngModel)]="newLead.division">
                  <option value="IT">IT Services</option>
                  <option value="NonIT">Non-IT (Security/Facility)</option>
                </select>
              </div>              <div class="form-group">
                <label>Sector</label>
                <select [(ngModel)]="newLead.sector">
                  <option value="Security">Security</option>
                  <option value="Facility">Facility Management</option>
                  <option value="Transport">Transport</option>
                  <option value="Software">Software Development</option>
                  <option value="ITES">ITES / BPO</option>
                </select>
              </div>              <div class="form-group">
                <label>Service Type</label>
                <input type="text" [(ngModel)]="newLead.serviceType" placeholder="e.g. Guarding, Staffing">
              </div>              <div class="form-group">
                <label>Estimated Value (₹)</label>
                <input type="number" [(ngModel)]="newLead.estimatedValue">
              </div>              <div class="form-group">
                <label>Pipeline Stage</label>
                <select [(ngModel)]="newLead.stage">
                  <option value="prospecting">Prospecting</option>
                  <option value="qualification">Qualification</option>
                  <option value="proposal">Proposal Sent</option>
                  <option value="negotiation">Negotiation</option>
                </select>
              </div>              <div class="form-group">
                 <label>Phone</label>
                 <input type="text" [(ngModel)]="newLead.contactPhone">
              </div>              <div class="form-group full-width">
                 <label>Email</label>
                 <input type="email" [(ngModel)]="newLead.contactEmail">
              </div>
            </div>
          </div>
          <footer class="modal-footer">
            <button class="btn-ghost" (click)="closeModal()">Cancel</button>
            <div class="spacer"></div>
            <button class="btn-enterprise" (click)="saveLead()">Save Lead</button>
          </footer>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page { padding: 24px; }
    .page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; }
    
    .tabs-container { margin-bottom: 24px; }
    .tabs { display: flex; gap: 4px; background: var(--surface2); padding: 4px; border-radius: var(--radius-sm); width: fit-content; }
    .tab {
      padding: 8px 18px; font-size: 13px; font-weight: 700; color: var(--text2);
      border-radius: 6px; cursor: pointer; border: none; background: transparent; transition: 0.2s;
      &.active { background: var(--surface); color: var(--brand-primary); box-shadow: var(--shadow); }
    }

    .card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 20px; box-shadow: var(--shadow); }
    .card-title { font-size: 14px; font-weight: 700; color: var(--text); margin-bottom: 16px; display: flex; align-items: center; gap: 8px; }

    .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.4); z-index: 1000; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(4px); }
    .modal-container { background: #fff; width: 750px; border-radius: 16px; overflow: hidden; animation: zoomIn 0.2s ease-out; box-shadow: var(--shadow-lg); }
    @keyframes zoomIn { from { transform: scale(0.95); opacity: 0; } to { transform: scale(1); opacity: 1; } }
    .modal-header { padding: 24px 30px; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; background: var(--surface2); }
    .modal-header h2 { margin: 0; font-size: 18px; font-weight: 800; color: var(--brand-primary); }
    .modal-body { padding: 30px; max-height: 70vh; overflow-y: auto; }
    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
    .form-group label { font-size: 12px; font-weight: 700; margin-bottom: 8px; display: block; color: var(--text2); }
    .form-group input, .form-group select { padding: 12px 14px; border: 1px solid var(--border); border-radius: 8px; width: 100%; font-size: 14px; background: var(--surface2); &:focus { border-color: var(--brand-mid); background: #fff; } }
    .form-group.full-width { grid-column: span 2; }
    .modal-footer { padding: 20px 30px; border-top: 1px solid var(--border); display: flex; align-items: center; background: var(--surface2); }
    .btn-ghost { background: transparent; border: 1px solid var(--border); color: var(--text2); padding: 10px 20px; border-radius: 8px; font-weight: 700; cursor: pointer; &:hover { background: #fff; } }
    .spacer { flex: 1; }
    .close-x { background: none; border: none; font-size: 28px; cursor: pointer; color: var(--text3); }
    .mb-4 { margin-bottom: 1.5rem; }
  `]
})
export class SalesPipelineComponent implements OnInit {
  tabs = ['All Sectors', 'IT', 'NonIT'];
  activeTab = 'All Sectors';
  leads: any[] = [];
  page = 1;
  totalPages = 1;
  showAddLead = false;
  pipelineStages: any[] = [];
  newLead: any = { division: 'NonIT', stage: 'prospecting' };

  columns = [
    { key: 'companyName', label: 'Company', type: 'text' as const },
    { key: 'sector', label: 'Sector', type: 'chip' as const },
    { key: 'stage', label: 'Stage', type: 'chip' as const },
    { key: 'estimatedValue', label: 'Value', type: 'currency' as const },
    { key: 'probability', label: 'Probability', type: 'progress' as const }
  ];

  constructor(
    private crmService: CrmService,
    private notify: NotificationService,
    private router: Router
  ) {}

  ngOnInit() { this.loadPipeline(); this.loadLeads(); }

  loadPipeline() {
    this.crmService.getPipeline().subscribe({
      next: data => {
        this.pipelineStages = (data.pipeline || []).map((s: any) => ({
          label: s._id, count: s.count, value: Math.round(s.totalValue / 100000)
        }));
      },
      error: () => this.notify.error('Pipeline Error', 'Could not load sales statistics')
    });
  }

  loadLeads() {
    const params: any = { page: this.page, limit: 25 };
    if (this.activeTab !== 'All Sectors') params.division = this.activeTab;
    this.crmService.getLeads(params).subscribe({
      next: data => {
        this.leads = data.leads || [];
        this.totalPages = data.pages || 1;
      },
      error: err => this.notify.error('Leads Error', err.error?.error || 'Could not load leads')
    });
  }

  openAddModal() {
    this.newLead = { division: 'NonIT', stage: 'prospecting', status: 'active', sector: 'Security' };
    this.showAddLead = true;
  }

  closeModal() {
    this.showAddLead = false;
  }

  saveLead() {
    if (!this.newLead.companyName || !this.newLead.sector) {
      this.notify.warning('Validation', 'Company Name and Sector are required');
      return;
    }

    this.crmService.createLead(this.newLead).subscribe({
      next: () => {
        this.notify.success('Lead Created', 'The prospect has been added to the pipeline');
        this.loadPipeline();
        this.loadLeads();
        this.closeModal();
      },
      error: err => {
        const msg = err.error?.errors ? err.error.errors.map((e:any)=>e.msg).join(', ') : (err.error?.error || 'Save failed');
        this.notify.error('Error', msg);
      }
    });
  }

  filterByDivision(tab: string) { this.activeTab = tab; this.page = 1; this.loadLeads(); }
  onPageChange(p: number) { this.page = p; this.loadLeads(); }
  onRowClick(row: any) {
    if (row.stage === 'won' || row.stage === 'mobilization' || row.stage === 'site_survey') {
      this.router.navigate(['/crm/surveys', row._id]);
    } else {
      this.notify.info('Lead Detail', 'Full lead management view coming soon. Only won/mobilization leads can access Site Survey.');
    }
  }
}
