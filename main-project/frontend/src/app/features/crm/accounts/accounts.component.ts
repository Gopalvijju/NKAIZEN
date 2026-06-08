/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { CrmService } from '@core/services/crm.service';
import { NotificationService } from '../../../core/services/notification.service';
import { SharedModule } from '@shared/shared.module';

@Component({
  selector: 'nk-crm-accounts',
  standalone: true,
  imports: [SharedModule],
  template: `
    <!-- eslint-disable @angular-eslint/template/label-has-associated-control, @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <div class="page-content animate-fade-in">
      <div class="page-header">
        <div>
          <h2>Client Accounts</h2>
          <p>360° view of all clients — CRM, Operations, Finance</p>
        </div>
        <button class="add-btn" (click)="openAddModal()">+ New Account</button>
      </div>

      <div class="card">
        <nk-data-table [columns]="columns" [data]="accounts" (rowClick)="onRowClick($event)"></nk-data-table>
      </div>      <!-- Add Account Modal -->      <div class="modal-overlay" *ngIf="showAddModal" (click)="closeModal()">
        <div class="modal-container" (click)="$event.stopPropagation()">
          <header class="modal-header">
            <h2>Add New Client Account</h2>
            <button class="close-x" (click)="closeModal()">&times;</button>
          </header>
          <div class="modal-body">
            <div class="form-grid">              <div class="form-group">
                <label>Company Name</label>
                <input type="text" [(ngModel)]="newAcc.companyName" placeholder="Legal Entity Name">
              </div>              <div class="form-group">
                <label>Industry</label>
                <select [(ngModel)]="newAcc.industry">
                  <option value="Logistics">Logistics</option>
                  <option value="Manufacturing">Manufacturing</option>
                  <option value="IT Services">IT Services</option>
                  <option value="Real Estate">Real Estate</option>
                  <option value="Healthcare">Healthcare</option>
                </select>
              </div>              <div class="form-group">
                <label>GST Number</label>
                <input type="text" [(ngModel)]="newAcc.gstNumber" placeholder="22AAAAA0000A1Z5">
              </div>              <div class="form-group">
                <label>Website</label>
                <input type="text" [(ngModel)]="newAcc.website" placeholder="https://">
              </div>              <div class="form-group full-width">
                 <label>Billing Address</label>
                 <input type="text" [(ngModel)]="newAcc.billingAddress">
              </div>              <div class="form-group">
                 <label>City</label>
                 <input type="text" [(ngModel)]="newAcc.city">
              </div>              <div class="form-group">
                 <label>State</label>
                 <input type="text" [(ngModel)]="newAcc.state">
              </div>
            </div>
          </div>
          <footer class="modal-footer">
            <button class="btn-secondary" (click)="closeModal()">Cancel</button>
            <div class="spacer"></div>
            <button class="btn-primary" (click)="saveAccount()">Create Account</button>
          </footer>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-content { padding: 24px; }
    .page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; }
    .page-header h2 { font-size: 24px; font-weight: 800; margin: 0; color: #2D2580; }
    .page-header p { font-size: 14px; color: #8a90a8; margin: 4px 0 0; }
    
    .add-btn { padding: 10px 20px; background: linear-gradient(135deg, #2D2580, #0F6E56); color: #fff; border: none; border-radius: 8px; font-weight: 700; cursor: pointer; transition: 0.2s; }
    .add-btn:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(45,37,128,0.3); }

    .card { background: #fff; border: 1px solid #e2e6f0; border-radius: 12px; padding: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.05); }

    .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 1000; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(8px); }
    .modal-container { background: #fff; width: 700px; border-radius: 16px; overflow: hidden; animation: zoomIn 0.2s ease-out; }
    @keyframes zoomIn { from { transform: scale(0.95); opacity: 0; } to { transform: scale(1); opacity: 1; } }
    
    .modal-header { padding: 24px 30px; border-bottom: 1px solid #e5e7eb; display: flex; justify-content: space-between; align-items: center; }
    .modal-header h2 { margin: 0; font-size: 20px; font-weight: 800; color: #2D2580; }
    
    .modal-body { padding: 30px; max-height: 60vh; overflow-y: auto; }
    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
    .form-group label { font-size: 12px; font-weight: 800; margin-bottom: 8px; display: block; color: #4a4f6a; text-transform: uppercase; }
    .form-group input, .form-group select { padding: 12px 14px; border: 1px solid #d1d5db; border-radius: 8px; width: 100%; font-size: 14px; outline: none; }
    .form-group input:focus { border-color: #2D2580; }
    .form-group.full-width { grid-column: 1 / -1; }

    .modal-footer { padding: 20px 30px; border-top: 1px solid #e5e7eb; display: flex; align-items: center; background: #f9fafb; }
    .btn-secondary { background: #e5e7eb; color: #4b5563; border: none; padding: 12px 24px; border-radius: 8px; font-weight: 700; cursor: pointer; }
    .btn-primary { background: #2D2580; color: #fff; border: none; padding: 12px 24px; border-radius: 8px; font-weight: 700; cursor: pointer; }
    .spacer { flex: 1; }
    .close-x { background: none; border: none; font-size: 28px; cursor: pointer; color: #9ca3af; }
    .animate-fade-in { animation: fadeIn 0.4s ease-out; }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
  `]
})
export class AccountsComponent implements OnInit {
  accounts: any[] = [];
  showAddModal = false;
  newAcc: any = { industry: 'Logistics' };

  columns = [
    { key: 'companyName', label: 'Account', type: 'text' as const },
    { key: 'industry', label: 'Industry', type: 'text' as const },
    { key: 'city', label: 'City', type: 'text' as const },
    { key: 'healthScore', label: 'Health', type: 'progress' as const },
    { key: 'status', label: 'Status', type: 'chip' as const }
  ];

  constructor(
    private crmService: CrmService,
    private notify: NotificationService
  ) {}
  
  ngOnInit() { 
    this.loadAccounts(); 
  }

  loadAccounts() {
    this.crmService.getAccounts().subscribe({
      next: d => this.accounts = d.accounts || [],
      error: err => this.notify.error('Failed to load accounts', err.error?.error || 'Server error')
    });
  }

  openAddModal() {
    this.newAcc = { 
      industry: 'Logistics', 
      status: 'active', 
      healthScore: 100,
      divisions: ['NonIT']
    };
    this.showAddModal = true;
  }

  closeModal() {
    this.showAddModal = false;
  }

  saveAccount() {
    if (!this.newAcc.companyName) {
      this.notify.warning('Required Field', 'Please enter Company Name');
      return;
    }

    this.crmService.createAccount(this.newAcc).subscribe({
      next: () => {
        this.notify.success('Account Created', `${this.newAcc.companyName} added successfully.`);
        this.loadAccounts();
        this.closeModal();
      },
      error: err => {
        this.notify.error('Creation Failed', err.error?.error || 'An error occurred while saving.');
      }
    });
  }

  onRowClick(_row: any) { /* detail view */ }
}
