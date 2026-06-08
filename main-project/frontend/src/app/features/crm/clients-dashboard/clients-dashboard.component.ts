/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { CrmService } from '@core/services/crm.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { NotificationService } from '../../../core/services/notification.service';
import { SharedModule } from '@shared/shared.module';

@Component({
  selector: 'nk-clients-dashboard',
  standalone: true,
  imports: [SharedModule],
  template: `
    <!-- eslint-disable @angular-eslint/template/label-has-associated-control, @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <div class="clients-container animate-fade-in">
      <!-- Page Header -->
      <header class="page-header">
        <div class="header-main">
          <h1>Clients Dashboard</h1>
          <p>CRM & Operations / Clients Management</p>
        </div>
        <div class="header-actions">
          <button class="btn-primary" (click)="openContractModal()">
            <span class="material-icons-outlined">add</span>
            Add New Contract
          </button>
        </div>
      </header>

      <!-- Sub-Navigation Tabs -->
      <div class="sub-nav-tabs">
        <button [class.active]="activeTab === 'contracts'" (click)="activeTab = 'contracts'">
          <span class="material-icons-outlined">description</span> Contracts
        </button>
        <button [class.active]="activeTab === 'licenses'" (click)="activeTab = 'licenses'">
          <span class="material-icons-outlined">verified_user</span> Licenses
        </button>
        <button [class.active]="activeTab === 'attendance'" (click)="activeTab = 'attendance'">
          <span class="material-icons-outlined">event_available</span> Attendance
        </button>
        <button [class.active]="activeTab === 'billing'" (click)="activeTab = 'billing'">
          <span class="material-icons-outlined">receipt</span> Billing
        </button>
        <button [class.active]="activeTab === 'receipts'" (click)="activeTab = 'receipts'">
          <span class="material-icons-outlined">payments</span> Receipts
        </button>
      </div>

      <div class="main-content">
        <!-- CONTRACTS TAB -->
        <div *ngIf="activeTab === 'contracts'" class="view-content animate-slide-up">
          <div class="filter-panel card">
            <div class="filter-grid">              <div class="filter-group">
                <label>Search Client ID/Name</label>
                <div class="input-with-icon">
                  <span class="material-icons-outlined">search</span>
                  <input type="text" [(ngModel)]="searchQuery" placeholder="Search contracts..." (keyup)="searchContracts()">
                </div>
              </div>
            </div>
          </div>

          <div class="table-card card">
            <div class="card-header">
              <h3>Contract Details</h3>
              <div class="table-stats">{{contracts.length}} active contracts</div>
            </div>
            <div class="table-responsive">
              <table class="premium-table">
                <thead>
                  <tr>
                    <th>ClientId</th>
                    <th>Name</th>
                    <th>Contract ID</th>
                    <th>Start Date</th>
                    <th>End Date</th>
                    <th class="text-center">Action</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let c of contracts">
                    <td class="id-cell">{{c.clientId}}</td>
                    <td><strong>{{c.name}}</strong></td>
                    <td>{{c.contractId}}</td>
                    <td>{{c.startDate | date:'mediumDate'}}</td>
                    <td>{{c.endDate | date:'mediumDate'}}</td>
                    <td>
                      <div class="action-btns">
                        <button class="btn-icon" (click)="viewContract(c)" title="View">
                          <span class="material-icons-outlined">visibility</span>
                        </button>
                        <button class="btn-icon" (click)="editContract(c)" title="Edit">
                          <span class="material-icons-outlined">edit</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- LICENSES TAB -->
        <div *ngIf="activeTab === 'licenses'" class="view-content animate-slide-up">
          <div class="card mb-4">
            <div class="card-header">
              <h3>Licenses Expiring this Month</h3>
            </div>
            <div class="empty-banner">
              <span class="material-icons-outlined">info</span>
              No license records found for the current month.
            </div>
          </div>

          <div class="card">
            <div class="card-header centered">
              <h3>Add New License</h3>
            </div>
            <div class="card-body">
              <form [formGroup]="licenseForm" class="form-grid">                <div class="form-group">
                  <label>Client ID<span class="required">*</span></label>
                  <select formControlName="clientId">
                    <option value="">--Select--</option>
                    <option *ngFor="let c of accounts" [value]="c.id">{{c.clientId}}</option>
                  </select>
                </div>                <div class="form-group">
                  <label>Client Name<span class="required">*</span></label>
                  <select formControlName="clientName">
                    <option value="">--Select--</option>
                    <option *ngFor="let c of accounts" [value]="c.companyName">{{c.companyName}}</option>
                  </select>
                </div>                <div class="form-group">
                  <label>License No<span class="required">*</span></label>
                  <input type="text" formControlName="licenseNo">
                </div>                <div class="form-group">
                  <label>Location of License Office</label>
                  <input type="text" formControlName="location">
                </div>                <div class="form-group">
                  <label>Start Date<span class="required">*</span></label>
                  <input type="date" formControlName="startDate">
                </div>                <div class="form-group">
                  <label>End Date<span class="required">*</span></label>
                  <input type="date" formControlName="endDate">
                </div>
                <div class="form-actions full-width">
                  <button class="btn-secondary" (click)="licenseForm.reset()">Clear</button>
                  <button class="btn-primary" (click)="saveLicense()">Save License</button>
                </div>
              </form>
            </div>
          </div>
        </div>

        <!-- ATTENDANCE TAB -->
        <div *ngIf="activeTab === 'attendance'" class="view-content animate-slide-up">
          <div class="card max-w-800 centered-card">
            <div class="card-header centered">
              <h3>Client Attendance Entry</h3>
            </div>
            <div class="card-body">
              <form [formGroup]="attendanceForm" class="form-grid">                <div class="form-group">
                  <label>Client ID<span class="required">*</span></label>
                  <select formControlName="clientId"><option value="">--Select--</option></select>
                </div>                <div class="form-group">
                  <label>Client Name</label>
                  <select formControlName="clientName"><option value="">--Select--</option></select>
                </div>                <div class="form-group">
                  <label>Phone Number(s)</label>
                  <input type="text" formControlName="phone">
                </div>                <div class="form-group">
                  <label>Our Contact Person</label>
                  <input type="text" formControlName="contactPerson">
                </div>                <div class="form-group">
                  <label>Month</label>
                  <div class="row-align">
                    <input type="month" formControlName="month">
                    <label class="check-box"><input type="checkbox"> Old</label>
                  </div>
                </div>                <div class="form-group">
                  <label>OT Calculation</label>
                  <select formControlName="otType"><option value="Days">In Terms of Days</option></select>
                </div>                <div class="form-group full-width">
                  <label>Attendance Mode</label>
                  <div class="row-align">
                    <label class="radio-box"><input type="radio" checked> All Records</label>
                  </div>
                </div>
                <div class="form-actions full-width">
                  <button class="btn-secondary">Cancel</button>
                  <button class="btn-primary" (click)="saveAttendance()">Save Attendance</button>
                </div>
              </form>
            </div>
          </div>
        </div>

        <!-- BILLING TAB -->
        <div *ngIf="activeTab === 'billing'" class="view-content animate-slide-up">
          <div class="card">
            <div class="card-header split-header">
              <h3>Client Billing Generation</h3>
              <button class="btn-link">One Time Bill</button>
            </div>
            <div class="card-body">
              <form [formGroup]="billingForm" class="form-grid">
                <div class="form-group full-width row-align gap-20">
                  <label class="check-box"><input type="checkbox" formControlName="allClients"> All Clients</label>
                  <label class="check-box"><input type="checkbox" formControlName="excludeGenerated"> Exclude Generated</label>
                </div>                <div class="form-group">
                  <label>Month<span class="required">*</span></label>
                  <div class="row-align">
                    <input type="month" formControlName="month">
                    <label class="check-box"><input type="checkbox"> Old</label>
                  </div>
                </div>                <div class="form-group">
                  <label>Type</label>
                  <select formControlName="type"><option value="Normal">Normal</option></select>
                </div>                <div class="form-group">
                  <label>Client ID<span class="required">*</span></label>
                  <select formControlName="clientId"><option value="">--Select--</option></select>
                </div>                <div class="form-group">
                  <label>Client Name<span class="required">*</span></label>
                  <div class="row-align">
                    <select formControlName="clientName" class="flex-1"><option value="">--Select--</option></select>
                    <button class="btn-action">Generate</button>
                  </div>                </div>                <div class="form-group"><label>Year</label><input type="text" formControlName="year"></div>                <div class="form-group"><label>From Date</label><input type="date" formControlName="from"></div>                <div class="form-group"><label>To Date</label><input type="date" formControlName="to"></div>                <div class="form-group"><label>Bill No</label><input type="text" formControlName="billNo"></div>                <div class="form-group"><label>Bill Date</label><input type="date" formControlName="billDate"></div>                <div class="form-group"><label>JP Code</label><input type="text" formControlName="jpCode"></div>                <div class="form-group"><label>Nature Of Supply</label><input type="text" formControlName="natureOfSupply"></div>                <div class="form-group"><label>Place Of Supply</label><input type="text" formControlName="placeOfSupply"></div>
                <div class="form-group"><label>PO No.</label><input type="text" formControlName="poNo"></div>
                
                <div class="form-actions full-width border-top">
                  <div class="row-align gap-20">
                    <label class="check-box"><input type="checkbox"> Copy</label>
                    <select class="w-60"><option>10</option></select>
                    <label class="check-box"><input type="checkbox"> Letter Head</label>
                  </div>
                  <div class="ml-auto row-align gap-10">
                    <button class="btn-secondary">Clear</button>
                    <button class="btn-primary" (click)="generateInvoice()">Generate Invoice</button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>

        <!-- RECEIPTS TAB -->
        <div *ngIf="activeTab === 'receipts'" class="view-content animate-slide-up">           <div class="receipts-hub">
             <div class="hub-card" (click)="onReceiptAction('add')">
               <div class="hub-icon"><span class="material-icons-outlined">add_card</span></div>
               <div class="hub-info">
                 <span class="hub-title">Add Receipt</span>
                 <span class="hub-desc">Record new client payment</span>
               </div>             </div>
             <div class="hub-card" (click)="onReceiptAction('details')">
               <div class="hub-icon"><span class="material-icons-outlined">list_alt</span></div>
               <div class="hub-info">
                 <span class="hub-title">Receipt Details</span>
                 <span class="hub-desc">View payment history</span>
               </div>             </div>
             <div class="hub-card" (click)="onReceiptAction('report')">
               <div class="hub-icon"><span class="material-icons-outlined">bar_chart</span></div>
               <div class="hub-info">
                 <span class="hub-title">Reports</span>
                 <span class="hub-desc">Financial analytics</span>
               </div>             </div>
             <div class="hub-card" (click)="onReceiptAction('vs')">
               <div class="hub-icon"><span class="material-icons-outlined">compare</span></div>
               <div class="hub-info">
                 <span class="hub-title">Bills vs Receipts</span>
                 <span class="hub-desc">Reconciliation view</span>
               </div>
             </div>
           </div>
        </div>
      </div>
    </div>

    <!-- Contract Modal -->
    <div class="modal-overlay" *ngIf="showContractModal">
      <div class="modal-container">
        <header class="modal-header">
          <h2>{{selectedContract ? 'Edit' : 'Add New'}} Contract</h2>
          <button class="close-x" (click)="showContractModal = false">&times;</button>
        </header>
        <div class="modal-body">
          <form [formGroup]="contractForm" class="form-grid">            <div class="form-group full-width">
              <label>Contract Title / Subject<span class="required">*</span></label>
              <input type="text" formControlName="title" placeholder="e.g. Annual Security Guarding - Site A">
            </div>            <div class="form-group">
              <label>Client Account<span class="required">*</span></label>
              <select formControlName="clientName" (change)="onAccountSelect($event)">
                <option value="">--Select Account--</option>
                <option *ngFor="let acc of accounts" [value]="acc.companyName">{{acc.companyName}}</option>
              </select>
            </div>            <div class="form-group">
              <label>Division<span class="required">*</span></label>
              <select formControlName="division">
                <option value="NonIT">Non-IT</option>
                <option value="IT">IT Services</option>
              </select>
            </div>            <div class="form-group">
              <label>Sector / Service<span class="required">*</span></label>
              <select formControlName="sector">
                <option value="Security">Security</option>
                <option value="Facility">Facility Management</option>
                <option value="Transport">Transport</option>
                <option value="Staffing">Staffing / HR</option>
                <option value="Software">Software</option>
              </select>
            </div>            <div class="form-group">
              <label>Annual Contract Value (₹)<span class="required">*</span></label>
              <input type="number" formControlName="contractValue">
            </div>            <div class="form-group">
              <label>Start Date<span class="required">*</span></label>
              <input type="date" formControlName="startDate">
            </div>            <div class="form-group">
              <label>End Date (Expiry)<span class="required">*</span></label>
              <input type="date" formControlName="endDate">
            </div>
          </form>
        </div>
        <footer class="modal-footer">
          <button class="btn-secondary" (click)="showContractModal = false">Cancel</button>
          <button class="btn-primary" (click)="saveContract()">{{selectedContract ? 'Update' : 'Create'}} Contract</button>
        </footer>
      </div>
    </div>
  `,
  styles: [`
    :host { --primary: #fbbf24; --primary-dark: #d97706; --bg-gray: #f9fafb; --text-main: #1f2937; --text-light: #6b7280; }
    .clients-container { padding: 30px; background: var(--bg-gray); min-height: 100vh; font-family: 'Outfit', sans-serif; }

    .page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px; }
    .header-main h1 { font-size: 28px; font-weight: 800; color: var(--text-main); margin: 0; }
    .header-main p { color: var(--text-light); margin: 5px 0 0; font-size: 14px; }

    .btn-primary { background: var(--primary); color: #000; border: none; padding: 12px 24px; border-radius: 8px; font-weight: 700; display: flex; align-items: center; gap: 8px; cursor: pointer; transition: 0.3s; box-shadow: 0 4px 6px -1px rgba(251, 191, 36, 0.4); }
    .btn-primary:hover { background: var(--primary-dark); transform: translateY(-2px); }
    .btn-secondary { background: #fff; color: var(--text-main); border: 1px solid #e5e7eb; padding: 10px 20px; border-radius: 8px; font-weight: 600; cursor: pointer; }
    .btn-icon { background: none; border: none; color: var(--text-light); cursor: pointer; padding: 6px; border-radius: 6px; transition: 0.2s; }
    .btn-icon:hover { background: #f3f4f6; color: var(--primary-dark); }
    .btn-link { background: none; border: none; color: #3b82f6; font-weight: 600; cursor: pointer; text-decoration: underline; padding: 0; }
    .btn-action { background: #3b82f6; color: #fff; border: none; padding: 8px 12px; border-radius: 6px; font-weight: 600; cursor: pointer; font-size: 12px; }

    .sub-nav-tabs { display: flex; gap: 10px; margin-bottom: 30px; border-bottom: 2px solid #e5e7eb; }
    .sub-nav-tabs button { background: none; border: none; padding: 12px 20px; font-size: 15px; font-weight: 600; color: var(--text-light); cursor: pointer; position: relative; display: flex; align-items: center; gap: 8px; }
    .sub-nav-tabs button.active { color: #000; }
    .sub-nav-tabs button.active::after { content: ''; position: absolute; bottom: -2px; left: 0; width: 100%; height: 3px; background: var(--primary); border-radius: 3px; }

    .card { background: #fff; border-radius: 12px; border: 1px solid #e5e7eb; box-shadow: 0 1px 3px rgba(0,0,0,0.1); overflow: hidden; }
    .filter-panel { padding: 20px; margin-bottom: 24px; }
    .filter-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 20px; }
    .filter-group { display: flex; flex-direction: column; gap: 8px; }
    .filter-group label { font-size: 12px; font-weight: 700; color: var(--text-light); text-transform: uppercase; }
    .input-with-icon { position: relative; }
    .input-with-icon .material-icons-outlined { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--text-light); }
    .input-with-icon input { padding: 10px 12px 10px 40px; border: 1px solid #d1d5db; border-radius: 8px; width: 100%; }

    .card-header { padding: 20px 24px; border-bottom: 1px solid #e5e7eb; display: flex; justify-content: space-between; align-items: center; }
    .card-header h3 { margin: 0; font-size: 18px; font-weight: 700; }
    .card-header.centered { justify-content: center; background: #f9fafb; }
    .card-header.split-header { display: flex; justify-content: space-between; }
    .table-stats { font-size: 13px; color: var(--text-light); }

    .premium-table { width: 100%; border-collapse: collapse; }
    .premium-table th { background: #f9fafb; padding: 16px 24px; text-align: left; font-size: 12px; font-weight: 700; color: var(--text-light); text-transform: uppercase; border-bottom: 1px solid #e5e7eb; }
    .premium-table td { padding: 16px 24px; border-bottom: 1px solid #f3f4f6; font-size: 14px; color: var(--text-main); }
    .premium-table tr:hover { background: #fffcf0; }
    .id-cell { font-family: 'JetBrains Mono', monospace; font-weight: 600; color: #3b82f6; }
    .action-btns { display: flex; gap: 8px; justify-content: center; }

    .empty-banner { padding: 40px; display: flex; align-items: center; justify-content: center; gap: 12px; color: var(--text-light); font-style: italic; background: #fffbeb; }

    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; padding: 24px; }
    .form-group { display: flex; flex-direction: column; gap: 8px; }
    .form-group label { font-size: 13px; font-weight: 700; color: var(--text-main); }
    .form-group input, .form-group select { padding: 10px; border: 1px solid #d1d5db; border-radius: 8px; outline: none; }
    .form-group input:focus { border-color: var(--primary); }
    .required { color: #ef4444; margin-left: 2px; }
    .full-width { grid-column: span 2; }
    .row-align { display: flex; align-items: center; gap: 10px; }
    .flex-1 { flex: 1; }
    .gap-20 { gap: 20px; }
    .gap-10 { gap: 10px; }
    .border-top { border-top: 1px solid #e5e7eb; margin-top: 20px; padding-top: 20px; }
    .ml-auto { margin-left: auto; }
    .w-60 { width: 60px; }

    .check-box, .radio-box { display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 600; cursor: pointer; }

    .receipts-hub { display: grid; grid-template-columns: repeat(2, 1fr); gap: 24px; padding: 24px; }
    .hub-card { background: #fff; padding: 24px; border-radius: 12px; border: 1px solid #e5e7eb; display: flex; align-items: center; gap: 20px; cursor: pointer; transition: 0.3s; }
    .hub-card:hover { transform: translateY(-4px); border-color: var(--primary); box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1); }
    .hub-icon { width: 56px; height: 56px; background: #fff7ed; color: #ea580c; border-radius: 12px; display: flex; align-items: center; justify-content: center; }
    .hub-icon span { font-size: 32px; }
    .hub-title { display: block; font-size: 16px; font-weight: 800; color: var(--text-main); }
    .hub-desc { font-size: 12px; color: var(--text-light); }

    .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 1000; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(4px); }
    .modal-container { background: #fff; width: 90%; max-width: 600px; border-radius: 16px; overflow: hidden; }
    .modal-header { padding: 20px 24px; border-bottom: 1px solid #e5e7eb; display: flex; justify-content: space-between; align-items: center; }
    .close-x { background: none; border: none; font-size: 28px; cursor: pointer; color: var(--text-light); }
    .modal-body { padding: 0; }
    .modal-footer { padding: 20px 24px; border-top: 1px solid #e5e7eb; display: flex; justify-content: flex-end; gap: 12px; }

    .animate-fade-in { animation: fadeIn 0.4s ease-out; }
    .animate-slide-up { animation: slideUp 0.5s ease-out; }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }

    .max-w-800 { max-width: 800px; }
    .centered-card { margin: 0 auto; }
    .mb-4 { margin-bottom: 24px; }
  `]
})
export class ClientsDashboardComponent implements OnInit {
  activeTab = 'contracts';
  searchQuery = '';
  contracts: any[] = [];
  accounts: any[] = [];
  
  showContractModal = false;
  selectedContract: any = null;
  contractForm: FormGroup;
  
  licenseForm: FormGroup;
  attendanceForm: FormGroup;
  billingForm: FormGroup;

  constructor(
    private crmService: CrmService,
    private fb: FormBuilder,
    private notify: NotificationService
  ) {
    this.contractForm = this.fb.group({
      title: ['', Validators.required],
      clientName: ['', Validators.required],
      division: ['NonIT', Validators.required],
      sector: ['Security', Validators.required],
      contractValue: [0, [Validators.required, Validators.min(0)]],
      startDate: ['', Validators.required],
      endDate: ['', Validators.required],
      accountId: ['']
    });

    this.licenseForm = this.fb.group({
      clientId: ['', Validators.required],
      clientName: ['', Validators.required],
      licenseNo: ['', Validators.required],
      location: [''],
      startDate: ['', Validators.required],
      endDate: ['', Validators.required]
    });

    this.attendanceForm = this.fb.group({
      clientId: ['', Validators.required],
      clientName: [''],
      phone: [''],
      contactPerson: [''],
      month: [''],
      otType: ['Days']
    });

    this.billingForm = this.fb.group({
      allClients: [false],
      excludeGenerated: [false],
      month: ['', Validators.required],
      type: ['Normal'],
      clientId: ['', Validators.required],
      clientName: ['', Validators.required],
      year: ['2026'],
      from: [''],
      to: [''],
      billNo: [''],
      billDate: [''],
      jpCode: [''],
      natureOfSupply: [''],
      placeOfSupply: [''],
      poNo: ['']
    });
  }

  ngOnInit() {
    this.loadData();
  }

  loadData() {
    this.crmService.getContracts().subscribe({
      next: d => this.contracts = d.contracts || (Array.isArray(d) ? d : []),
      error: () => this.notify.error('Error', 'Failed to load contracts')
    });
    this.crmService.getAccounts().subscribe({
      next: d => this.accounts = d.accounts || (Array.isArray(d) ? d : []),
      error: () => this.notify.error('Error', 'Failed to load accounts')
    });
  }

  searchContracts() {
    this.crmService.getContracts({ q: this.searchQuery }).subscribe(d => this.contracts = d.contracts || (Array.isArray(d) ? d : []));
  }

  openContractModal() {
    this.selectedContract = null;
    this.contractForm.reset({ division: 'NonIT', sector: 'Security', contractValue: 0 });
    this.showContractModal = true;
  }

  viewContract(contract: any) {
    this.selectedContract = contract;
    this.contractForm.patchValue(contract);
    this.showContractModal = true;
  }

  editContract(contract: any) {
    this.selectedContract = contract;
    const patchData = { ...contract };
    if (patchData.startDate) patchData.startDate = patchData.startDate.split('T')[0];
    if (patchData.endDate) patchData.endDate = patchData.endDate.split('T')[0];
    this.contractForm.patchValue(patchData);
    this.showContractModal = true;
  }

  saveContract() {
    if (this.contractForm.invalid) {
      this.notify.warning('Form Invalid', 'Please check all required fields.');
      return;
    }

    const data = this.contractForm.value;
    const obs = this.selectedContract ? 
      this.crmService.updateContract(this.selectedContract._id || this.selectedContract.id, data) : 
      this.crmService.createContract(data);

    obs.subscribe({
      next: () => {
        this.notify.success(this.selectedContract ? 'Contract Updated' : 'Contract Created');
        this.loadData();
        this.showContractModal = false;
      },
      error: err => {
        const msg = err.error?.errors ? err.error.errors.map((e:any)=>e.msg).join(', ') : (err.error?.error || 'Failed to save contract');
        this.notify.error('Error', msg);
      }
    });
  }

  onAccountSelect(event: any) {
    const name = event.target.value;
    const acc = this.accounts.find(a => a.companyName === name);
    if (acc) {
      this.contractForm.patchValue({ accountId: acc._id || acc.id });
    }
  }

  saveLicense() {
    if (this.licenseForm.invalid) {
      this.notify.warning('Validation', 'Please fill all required fields for the license.');
      return;
    }
    this.crmService.createLicense(this.licenseForm.value).subscribe({
      next: () => {
        this.notify.success('License Saved');
        this.licenseForm.reset();
      },
      error: err => this.notify.error('License Error', err.error?.error || 'Save failed')
    });
  }

  saveAttendance() {
    if (this.attendanceForm.invalid) {
      this.notify.warning('Validation', 'Please select a client and month.');
      return;
    }
    this.crmService.saveAttendance(this.attendanceForm.value).subscribe({
      next: () => this.notify.success('Attendance Saved', 'Records updated successfully.'),
      error: err => this.notify.error('Error', err.error?.error || 'Failed to save attendance')
    });
  }

  generateInvoice() {
    if (this.billingForm.invalid) {
      this.notify.warning('Validation', 'Please check billing details.');
      return;
    }
    this.crmService.generateBill(this.billingForm.value).subscribe({
      next: () => this.notify.success('Invoice Generated'),
      error: err => this.notify.error('Generation Failed', err.error?.error || 'Server error')
    });
  }

  onReceiptAction(action: string) {
    console.log('Receipt action:', action);
  }
}
