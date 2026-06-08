/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { SharedModule } from '@shared/shared.module';
import { PayrollService } from '@core/services/payroll.service';
import { AuthService } from '@core/services/auth.service';

@Component({
  selector: 'nk-payslip',
  standalone: true,
  imports: [SharedModule],
  template: `
    <!-- eslint-disable @angular-eslint/template/label-has-associated-control, @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <div class="p-6 max-w-4xl mx-auto animate-fade-in">
      <header class="page-header mb-12 text-center">
        <h1 class="text-4xl font-black text-gray-900 tracking-tight">Monthly Payslips</h1>
        <p class="text-gray-500 mt-2">Access your official salary statements securely</p>
      </header>

      <!-- DROPDOWN SELECTION SECTION -->
      <div class="selection-container bg-white p-10 rounded-3xl border border-gray-100 shadow-xl max-w-2xl mx-auto">        <div class="flex flex-col gap-6">
          <label class="text-xs font-black text-blue-600 uppercase tracking-widest text-center">Select Pay Period</label>
          
          <div class="relative custom-dropdown">
            <select [(ngModel)]="selectedMonthForView" 
                    class="w-full appearance-none bg-gray-50 border-2 border-gray-100 rounded-2xl px-6 py-5 text-lg font-bold text-gray-800 focus:border-blue-500 focus:bg-white transition-all outline-none cursor-pointer">
              <option value="" disabled>Choose a month...</option>
              <option *ngFor="let record of history" [value]="record.month">
                {{record.month | date:'MMMM yyyy'}}
              </option>
            </select>
            <span class="material-icons-outlined absolute right-6 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
              expand_more
            </span>
          </div>

          <button (click)="viewPayslip(selectedMonthForView)" 
                  [disabled]="!selectedMonthForView"
                  class="w-full bg-gradient-to-r from-blue-700 to-blue-900 text-white rounded-2xl py-5 text-lg font-black shadow-lg hover:shadow-2xl hover:-translate-y-1 transition-all disabled:opacity-50 disabled:translate-y-0 disabled:shadow-none">
            View Salary Statement
          </button>
        </div>

        <div class="mt-8 flex items-center justify-center gap-6 text-gray-400">
          <div class="flex items-center gap-2 text-xs font-bold uppercase tracking-tighter">
            <span class="material-icons-outlined text-sm">verified_user</span> Encrypted
          </div>
          <div class="flex items-center gap-2 text-xs font-bold uppercase tracking-tighter">
            <span class="material-icons-outlined text-sm">picture_as_pdf</span> PDF Ready
          </div>
        </div>
      </div>      <!-- PAYSLIP POPUP MODAL -->      <div class="modal-overlay" *ngIf="selectedPayslip" (click)="selectedPayslip = null">
        <div class="modal-container payslip-modal animate-fade-in" (click)="$event.stopPropagation()">
          <header class="payslip-header">
            <div class="org-info">
              <div class="logo-placeholder">NK</div>
              <div>
                <h2>{{selectedPayslip.header.orgName}}</h2>
                <p>Salary Slip for {{selectedPayslip.header.month | date:'MMMM yyyy'}}</p>
              </div>
            </div>
            <div class="header-actions">
              <button class="print-btn" (click)="downloadPDF()">
                <span class="material-icons-outlined">print</span>
              </button>
              <button class="close-btn" (click)="selectedPayslip = null">&times;</button>
            </div>
          </header>

          <div class="modal-body payslip-body">
            <!-- Employee Summary Row -->
            <div class="emp-summary-grid mb-8">              <div class="summary-item">
                <label>Name</label>
                <div class="value">{{selectedPayslip.header.empName}}</div>
              </div>              <div class="summary-item">
                <label>Employee Code</label>
                <div class="value">{{selectedPayslip.header.empCode}}</div>
              </div>              <div class="summary-item">
                <label>Designation</label>
                <div class="value">{{selectedPayslip.header.designation}}</div>
              </div>              <div class="summary-item">
                <label>Department</label>
                <div class="value">{{selectedPayslip.header.department}}</div>
              </div>
            </div>

            <div class="payslip-content-grid">
              <!-- Earnings Section -->
              <div class="content-column earnings">
                <h3 class="column-title"><span class="dot bg-green-500"></span> Earnings</h3>
                <div class="item-list">
                  <div class="list-row" *ngFor="let item of earningsList">
                    <span class="label">{{item.label}}</span>
                    <span class="amount">₹{{item.value?.toLocaleString()}}</span>
                  </div>
                </div>
                <div class="total-row mt-auto">
                  <span>Gross Earnings</span>
                  <span class="amount">₹{{selectedPayslip.earnings.grossEarnings?.toLocaleString()}}</span>
                </div>
              </div>

              <!-- Deductions Section -->
              <div class="content-column deductions">
                <h3 class="column-title"><span class="dot bg-red-500"></span> Deductions</h3>
                <div class="item-list">
                  <div class="list-row" *ngFor="let item of deductionsList">
                    <span class="label">{{item.label}}</span>
                    <span class="amount text-red-600">₹{{item.value?.toLocaleString()}}</span>
                  </div>
                </div>
                <div class="total-row mt-auto">
                  <span>Total Deductions</span>
                  <span class="amount">₹{{selectedPayslip.deductions.totalDeductions?.toLocaleString()}}</span>
                </div>
              </div>
            </div>

            <!-- Net Pay Footer -->
            <div class="net-pay-banner">
              <div class="net-info">
                <span class="label text-gray-400">Net Take Home Pay</span>
                <span class="amount">₹{{selectedPayslip.netPay?.toLocaleString()}}</span>
              </div>
              <div class="words text-right italic text-xs text-gray-500 max-w-[200px]">
                * Amount credited to your bank account ending in **{{selectedPayslip.header.bankAccSuffix || '4321'}}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-header h1 { letter-spacing: -1px; }
    
    .status-badge { font-size: 10px; }
    
    .modal-overlay { 
      position: fixed; inset: 0; background: rgba(26, 29, 46, 0.85); 
      z-index: 1000; display: flex; align-items: center; justify-content: center; 
      backdrop-filter: blur(8px); padding: 20px;
    }
    
    .payslip-modal { 
      background: #fff; width: 100%; max-width: 850px; border-radius: 24px; 
      overflow: hidden; display: flex; flex-direction: column; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
    }
    
    .payslip-header { 
      padding: 30px; background: linear-gradient(135deg, #1e3a8a, #1d4ed8); 
      color: #fff; display: flex; justify-content: space-between; align-items: center; 
    }
    
    .org-info { display: flex; align-items: center; gap: 20px; }
    .logo-placeholder { 
      width: 50px; height: 50px; background: rgba(255,255,255,0.2); 
      border-radius: 12px; display: flex; align-items: center; justify-content: center; 
      font-weight: 900; font-size: 20px; 
    }
    .org-info h2 { margin: 0; font-size: 22px; font-weight: 800; line-height: 1; }
    .org-info p { margin: 4px 0 0; opacity: 0.8; font-size: 14px; }
    
    .header-actions { display: flex; gap: 15px; align-items: center; }
    .print-btn { background: rgba(255,255,255,0.1); border: none; color: #fff; width: 40px; height: 40px; border-radius: 10px; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.2s; }
    .print-btn:hover { background: rgba(255,255,255,0.2); }
    .close-btn { background: none; border: none; font-size: 32px; color: #fff; cursor: pointer; line-height: 1; opacity: 0.7; }
    .close-btn:hover { opacity: 1; }

    .payslip-body { padding: 40px; }
    
    .emp-summary-grid { 
      display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); 
      gap: 24px; background: #f8fafc; padding: 20px; border-radius: 16px; 
    }
    .summary-item label { display: block; font-size: 10px; font-weight: 800; color: #94a3b8; text-transform: uppercase; margin-bottom: 4px; }
    .summary-item .value { font-size: 14px; font-weight: 700; color: #1e293b; }
    
    .payslip-content-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; min-height: 250px; }
    .column-title { font-size: 12px; font-weight: 800; color: #1e293b; text-transform: uppercase; display: flex; align-items: center; gap: 8px; margin-bottom: 20px; }
    .dot { width: 8px; height: 8px; border-radius: 50%; }
    
    .list-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #f1f5f9; font-size: 14px; }
    .list-row .label { color: #64748b; }
    .list-row .amount { font-weight: 700; color: #1e293b; }
    
    .total-row { display: flex; justify-content: space-between; padding: 15px 0; border-top: 2px solid #f1f5f9; font-weight: 800; font-size: 15px; color: #1e293b; }

    .net-pay-banner { 
      margin-top: 40px; padding: 24px; background: #eff6ff; border-radius: 16px; 
      display: flex; justify-content: space-between; align-items: center;
      border: 1px dashed #bfdbfe;
    }
    .net-info { display: flex; flex-direction: column; }
    .net-info .amount { font-size: 32px; font-weight: 900; color: #1e3a8a; line-height: 1; margin-top: 4px; }
    
    .animate-fade-in { animation: fadeIn 0.4s ease-out; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
  `]
})
export class PayslipComponent implements OnInit {
  history: any[] = [];
  loading = false;
  selectedMonthForView = '';
  selectedPayslip: any = null;
  earningsList: any[] = [];
  deductionsList: any[] = [];

  constructor(
    private payrollService: PayrollService,
    private authService: AuthService
  ) {}

  ngOnInit() {
    this.loadHistory();
  }

  loadHistory() {
    const user = this.authService.currentUser;
    if (!user) return;
    const empId = user.employeeId || user.id;
    
    this.loading = true;
    this.payrollService.getPayslipHistory(empId).subscribe({
      next: (res) => {
        this.history = res.history || [];
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading history:', err);
        this.loading = false;
      }
    });
  }

  viewPayslip(month: string) {
    const user = this.authService.currentUser;
    if (!user) return;
    const empId = user.employeeId || user.id;

    this.loading = true;
    this.payrollService.getPayslip(empId, month).subscribe({
      next: (res) => {
        this.selectedPayslip = res.payslip;
        this.prepareLists();
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading payslip:', err);
        this.loading = false;
      }
    });
  }

  prepareLists() {
    if (!this.selectedPayslip) return;
    
    const e = this.selectedPayslip.earnings;
    this.earningsList = [
      { label: 'Basic Salary', value: e.basic },
      { label: 'HRA', value: e.hra },
      { label: 'DA', value: e.da },
      { label: 'Conveyance', value: e.conveyance },
      { label: 'Medical Allowance', value: e.medical },
      { label: 'Special Allowance', value: e.specialAllowance },
      { label: 'Overtime Pay', value: e.overtimePay },
      { label: 'Night Shift Allowance', value: e.nightAllowance },
      { label: 'Variable Pay', value: e.variablePay }
    ].filter(i => i.value > 0);

    const d = this.selectedPayslip.deductions;
    this.deductionsList = [
      { label: 'PF Employee', value: d.pfEmployee },
      { label: 'ESI Employee', value: d.esiEmployee },
      { label: 'Professional Tax', value: d.professionalTax },
      { label: 'TDS / Income Tax', value: d.tds },
      { label: 'Loan Recovery / Advance', value: d.advanceRecovery + d.loanEmi }
    ].filter(i => i.value > 0);
  }

  downloadPDF() {
    window.print();
  }
}
