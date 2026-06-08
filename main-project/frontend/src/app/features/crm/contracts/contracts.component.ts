/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { CrmService } from '@core/services/crm.service';
import { NotificationService } from '../../../core/services/notification.service';
import { SharedModule } from '@shared/shared.module';

@Component({
  selector: 'nk-crm-contracts',
  standalone: true,
  imports: [SharedModule],
  template: `
    <!-- eslint-disable @angular-eslint/template/label-has-associated-control, @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <div class="page animate-fade-in">
      <header class="page-header">
        <div class="header-main">
          <h1 class="sec-title">Contracts</h1>
          <p class="sec-sub">All active, expiring, and draft contracts with auto-renewal alerts.</p>
        </div>
        <div class="header-actions">
          <button class="btn-enterprise" (click)="openAddModal()">
            <span class="material-icons-outlined">add</span>
            New Contract
          </button>
        </div>
      </header>

      <!-- Summary cards -->
      <div class="summary-row">
        <div class="summary-card" *ngFor="let s of summary">
          <div class="s-value">{{ s.value }}</div>
          <div class="s-label">{{ s.label }}</div>
        </div>
      </div>

      <!-- Filter tabs -->
      <div class="tabs-bar">
        <button *ngFor="let t of statusTabs" class="tab" [class.active]="activeStatus === t.key" (click)="setStatus(t.key)">
          {{ t.label }}
          <span class="badge" *ngIf="t.count > 0">{{ t.count }}</span>
        </button>
      </div>

      <div class="card">
        <nk-data-table
          [columns]="columns"
          [data]="filtered"
          [currentPage]="page"
          [totalPages]="totalPages"
          (pageChange)="onPageChange($event)"
          (rowClick)="openDetail($event)">
        </nk-data-table>
      </div>

      <!-- New Contract Modal -->
      <div class="modal-overlay" *ngIf="showModal" (click)="closeModal()">
        <div class="modal-container" (click)="$event.stopPropagation()">
          <header class="modal-header">
            <h2>New Contract</h2>
            <button class="close-x" (click)="closeModal()">&times;</button>
          </header>
          <div class="modal-body">
            <div class="form-grid">
              <div class="form-group">
                <label>Contract Number</label>
                <input type="text" [(ngModel)]="newContract.contractNumber" [placeholder]="suggestedNumber">
              </div>
              <div class="form-group">
                <label>Client Name *</label>
                <input type="text" [(ngModel)]="newContract.clientName" placeholder="Client legal name">
              </div>
              <div class="form-group">
                <label>Sector</label>
                <select [(ngModel)]="newContract.sector">
                  <option value="Security">Security</option>
                  <option value="Facility">Facility Management</option>
                  <option value="Transport">Transport</option>
                  <option value="Software">Software Development</option>
                  <option value="ITES">ITES / BPO</option>
                </select>
              </div>
              <div class="form-group">
                <label>Division</label>
                <select [(ngModel)]="newContract.division">
                  <option value="NonIT">Non-IT</option>
                  <option value="IT">IT</option>
                </select>
              </div>
              <div class="form-group">
                <label>Annual Contract Value (₹) *</label>
                <input type="number" [(ngModel)]="newContract.contractValue" placeholder="0">
              </div>
              <div class="form-group">
                <label>Renewal Type</label>
                <select [(ngModel)]="newContract.renewalType">
                  <option value="auto">Auto Renewal</option>
                  <option value="manual">Manual Renewal</option>
                  <option value="none">One-time</option>
                </select>
              </div>
              <div class="form-group">
                <label>Start Date *</label>
                <input type="date" [(ngModel)]="newContract.startDate">
              </div>
              <div class="form-group">
                <label>End Date *</label>
                <input type="date" [(ngModel)]="newContract.endDate">
              </div>
              <div class="form-group">
                <label>Notice Period (days)</label>
                <input type="number" [(ngModel)]="newContract.noticePeriodDays" placeholder="30">
              </div>
              <div class="form-group">
                <label>Status</label>
                <select [(ngModel)]="newContract.status">
                  <option value="draft">Draft</option>
                  <option value="active">Active</option>
                </select>
              </div>
              <div class="form-group full-width">
                <label>Notes</label>
                <input type="text" [(ngModel)]="newContract.notes" placeholder="Additional notes…">
              </div>
            </div>
          </div>
          <footer class="modal-footer">
            <button class="btn-ghost" (click)="closeModal()">Cancel</button>
            <div class="spacer"></div>
            <button class="btn-enterprise" [disabled]="saving" (click)="saveContract()">
              {{ saving ? 'Saving…' : 'Create Contract' }}
            </button>
          </footer>
        </div>
      </div>

      <!-- Detail Slide-over -->
      <div class="overlay" *ngIf="selected" (click)="selected = null"></div>
      <div class="slideover" *ngIf="selected">
        <div class="so-header">
          <div>
            <div class="so-title">{{ selected.contractNumber }}</div>
            <div class="so-sub">{{ selected.clientName }} · {{ selected.sector }}</div>
          </div>
          <button class="close-x" (click)="selected = null">&times;</button>
        </div>
        <div class="so-body">
          <div class="detail-row" *ngFor="let f of detailFields()">
            <span class="detail-label">{{ f.label }}</span>
            <span class="detail-value">{{ f.value }}</span>
          </div>
          <div *ngIf="isExpiringSoon(selected)" class="expiry-alert">
            ⚠️ Expiring within 30 days
          </div>
          <div *ngIf="selected.notes" class="notes-box">{{ selected.notes }}</div>
        </div>
        <div class="so-footer">
          <button class="btn-ghost" (click)="selected = null">Close</button>
          <div class="spacer"></div>
          <button class="btn-enterprise" (click)="renewContract()">Renew Contract</button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page { padding: 24px; }
    .page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; }

    .summary-row { display: flex; gap: 16px; margin-bottom: 20px; flex-wrap: wrap; }
    .summary-card { background: var(--surface, #fff); border: 1px solid var(--border, #e5e7eb); border-radius: 10px; padding: 16px 24px; flex: 1; min-width: 120px; }
    .s-value { font-size: 26px; font-weight: 800; color: var(--brand-primary, #2D2580); }
    .s-label { font-size: 12px; color: var(--text2, #6b7280); margin-top: 2px; }

    .tabs-bar { display: flex; gap: 4px; background: var(--surface2, #f3f4f6); padding: 4px; border-radius: 8px; margin-bottom: 16px; width: fit-content; }
    .tab { padding: 7px 16px; font-size: 13px; font-weight: 600; color: var(--text2, #6b7280); border-radius: 6px; cursor: pointer; border: none; background: transparent; transition: 0.15s; display: flex; align-items: center; gap: 6px; }
    .tab.active { background: #fff; color: var(--brand-primary, #2D2580); box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
    .badge { background: #fee2e2; color: #dc2626; font-size: 10px; font-weight: 800; padding: 1px 6px; border-radius: 10px; }
    .tab.active .badge { background: #dbeafe; color: #1d4ed8; }

    .card { background: var(--surface, #fff); border: 1px solid var(--border, #e5e7eb); border-radius: 12px; padding: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.05); }

    .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.45); z-index: 1000; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(4px); }
    .modal-container { background: #fff; width: 760px; max-width: 95vw; border-radius: 16px; overflow: hidden; animation: zoomIn 0.2s ease-out; box-shadow: 0 20px 60px rgba(0,0,0,0.2); }
    @keyframes zoomIn { from { transform: scale(0.95); opacity: 0; } to { transform: scale(1); opacity: 1; } }
    .modal-header { padding: 22px 28px; border-bottom: 1px solid var(--border, #e5e7eb); display: flex; justify-content: space-between; align-items: center; background: var(--surface2, #f9fafb); }
    .modal-header h2 { margin: 0; font-size: 18px; font-weight: 800; color: var(--brand-primary, #2D2580); }
    .modal-body { padding: 28px; max-height: 65vh; overflow-y: auto; }
    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .form-group label { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: var(--text2, #6b7280); display: block; margin-bottom: 6px; }
    .form-group input, .form-group select { width: 100%; padding: 10px 12px; border: 1px solid var(--border, #d1d5db); border-radius: 8px; font-size: 13px; background: var(--surface2, #f9fafb); outline: none; box-sizing: border-box; }
    .form-group input:focus, .form-group select:focus { border-color: var(--brand-primary, #2D2580); background: #fff; }
    .form-group.full-width { grid-column: 1 / -1; }
    .modal-footer { padding: 18px 28px; border-top: 1px solid var(--border, #e5e7eb); display: flex; align-items: center; background: var(--surface2, #f9fafb); }

    .overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.3); z-index: 900; }
    .slideover { position: fixed; top: 0; right: 0; width: 420px; max-width: 100vw; height: 100vh; background: #fff; z-index: 950; box-shadow: -4px 0 32px rgba(0,0,0,0.15); display: flex; flex-direction: column; animation: slideIn 0.25s ease-out; }
    @keyframes slideIn { from { transform: translateX(100%); } to { transform: translateX(0); } }
    .so-header { padding: 24px; border-bottom: 1px solid var(--border, #e5e7eb); display: flex; justify-content: space-between; align-items: flex-start; background: var(--surface2, #f9fafb); }
    .so-title { font-size: 16px; font-weight: 800; color: var(--brand-primary, #2D2580); }
    .so-sub { font-size: 12px; color: var(--text2, #6b7280); margin-top: 2px; }
    .so-body { flex: 1; overflow-y: auto; padding: 24px; }
    .detail-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid var(--border, #f3f4f6); font-size: 13px; }
    .detail-label { color: var(--text2, #6b7280); font-weight: 600; }
    .detail-value { color: var(--text, #111); text-align: right; }
    .expiry-alert { background: #fff7ed; border: 1px solid #fed7aa; color: #c2410c; padding: 10px 14px; border-radius: 8px; font-size: 13px; font-weight: 600; margin-top: 16px; }
    .notes-box { background: var(--surface2, #f9fafb); border-radius: 8px; padding: 12px; font-size: 13px; color: var(--text2, #6b7280); margin-top: 16px; }
    .so-footer { padding: 20px 24px; border-top: 1px solid var(--border, #e5e7eb); display: flex; align-items: center; background: var(--surface2, #f9fafb); }

    .spacer { flex: 1; }
    .btn-ghost { background: transparent; border: 1px solid var(--border, #d1d5db); color: var(--text2, #6b7280); padding: 10px 20px; border-radius: 8px; font-weight: 600; cursor: pointer; font-size: 13px; }
    .close-x { background: none; border: none; font-size: 26px; cursor: pointer; color: var(--text3, #9ca3af); line-height: 1; }
  `]
})
export class ContractsComponent implements OnInit {
  contracts: any[] = [];
  filtered: any[] = [];
  selected: any = null;
  activeStatus = 'all';
  page = 1;
  totalPages = 1;
  showModal = false;
  saving = false;
  suggestedNumber = '';
  newContract: any = { sector: 'Security', division: 'NonIT', renewalType: 'auto', status: 'active' };

  columns = [
    { key: 'contractNumber', label: 'Contract',  type: 'text' as const },
    { key: 'clientName',     label: 'Client',    type: 'text' as const },
    { key: 'sector',         label: 'Sector',    type: 'chip' as const },
    { key: 'contractValue',  label: 'Value/yr',  type: 'currency' as const },
    { key: 'startDate',      label: 'Start',     type: 'date' as const },
    { key: 'endDate',        label: 'Expiry',    type: 'date' as const },
    { key: 'status',         label: 'Status',    type: 'chip' as const }
  ];

  get statusTabs() {
    const expiring = this.contracts.filter(c => this.isExpiringSoon(c) && c.status === 'active').length;
    return [
      { key: 'all',      label: 'All',           count: 0 },
      { key: 'active',   label: 'Active',         count: 0 },
      { key: 'expiring', label: 'Expiring Soon',  count: expiring },
      { key: 'expired',  label: 'Expired',        count: 0 },
      { key: 'draft',    label: 'Draft',          count: 0 }
    ];
  }

  get summary() {
    const total  = this.contracts.length;
    const active = this.contracts.filter(c => c.status === 'active').length;
    const exp    = this.contracts.filter(c => this.isExpiringSoon(c)).length;
    const value  = this.contracts.reduce((s, c) => s + (c.contractValue || 0), 0);
    return [
      { label: 'Total Contracts', value: total },
      { label: 'Active',          value: active },
      { label: 'Expiring Soon',   value: exp },
      { label: 'Total Value (₹L)', value: (value / 100000).toFixed(1) }
    ];
  }

  constructor(private crmService: CrmService, private notify: NotificationService) {}

  ngOnInit() { this.load(); }

  load() {
    this.crmService.getContracts().subscribe({
      next: d => { this.contracts = d.contracts || []; this.applyFilter(); },
      error: err => this.notify.error('Failed to load contracts', err.error?.error || 'Server error')
    });
  }

  setStatus(key: string) { this.activeStatus = key; this.page = 1; this.applyFilter(); }

  applyFilter() {
    const now = new Date();
    let list = [...this.contracts];
    if (this.activeStatus === 'active')   list = list.filter(c => c.status === 'active' && !this.isExpiringSoon(c));
    if (this.activeStatus === 'expiring') list = list.filter(c => this.isExpiringSoon(c));
    if (this.activeStatus === 'expired')  list = list.filter(c => c.status === 'expired' || (c.endDate && new Date(c.endDate) < now));
    if (this.activeStatus === 'draft')    list = list.filter(c => c.status === 'draft');
    this.filtered = list;
    this.totalPages = Math.ceil(list.length / 25) || 1;
  }

  isExpiringSoon(c: any): boolean {
    if (!c?.endDate) return false;
    const end = new Date(c.endDate);
    const now = new Date();
    const diff = (end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
    return diff >= 0 && diff <= 30;
  }

  openAddModal() {
    const now = new Date();
    this.suggestedNumber = `CNT-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}-${String(Math.floor(Math.random() * 900) + 100)}`;
    this.newContract = { sector: 'Security', division: 'NonIT', renewalType: 'auto', status: 'active', contractNumber: this.suggestedNumber };
    this.showModal = true;
  }

  closeModal() { this.showModal = false; this.saving = false; }

  saveContract() {
    if (!this.newContract.clientName?.trim()) { this.notify.warning('Required', 'Client Name is required'); return; }
    if (!this.newContract.contractValue)      { this.notify.warning('Required', 'Contract Value is required'); return; }
    if (!this.newContract.startDate)          { this.notify.warning('Required', 'Start Date is required'); return; }
    if (!this.newContract.endDate)            { this.notify.warning('Required', 'End Date is required'); return; }
    this.saving = true;
    this.crmService.createContract(this.newContract).subscribe({
      next: () => {
        this.notify.success('Contract Created', `Contract for ${this.newContract.clientName} saved`);
        this.load();
        this.closeModal();
      },
      error: err => {
        this.notify.error('Error', err.error?.error || 'Save failed');
        this.saving = false;
      }
    });
  }

  openDetail(row: any) { this.selected = row; }

  detailFields() {
    if (!this.selected) return [];
    return [
      { label: 'Client',         value: this.selected.clientName },
      { label: 'Sector',         value: this.selected.sector },
      { label: 'Division',       value: this.selected.division },
      { label: 'Annual Value',   value: `₹${(this.selected.contractValue || 0).toLocaleString('en-IN')}` },
      { label: 'Start Date',     value: this.selected.startDate ? new Date(this.selected.startDate).toLocaleDateString('en-IN') : '—' },
      { label: 'End Date',       value: this.selected.endDate ? new Date(this.selected.endDate).toLocaleDateString('en-IN') : '—' },
      { label: 'Renewal Type',   value: this.selected.renewalType || '—' },
      { label: 'Notice Period',  value: this.selected.noticePeriodDays ? `${this.selected.noticePeriodDays} days` : '—' },
      { label: 'Status',         value: this.selected.status }
    ];
  }

  renewContract() {
    this.notify.info('Renew Contract', 'Open the new contract form pre-filled with this contract\'s details to create a renewal.');
    if (this.selected) {
      const end = this.selected.endDate ? new Date(this.selected.endDate) : new Date();
      end.setFullYear(end.getFullYear() + 1);
      const now = new Date();
      this.newContract = {
        ...this.selected,
        contractNumber: `CNT-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}-R${String(Math.floor(Math.random() * 900) + 100)}`,
        startDate: this.selected.endDate,
        endDate: end.toISOString().split('T')[0],
        status: 'draft'
      };
      this.selected = null;
      this.showModal = true;
    }
  }

  onPageChange(p: number) { this.page = p; }
}
