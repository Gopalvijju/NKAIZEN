/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { HrService } from '@core/services/hr.service';
import { AuthService } from '@core/services/auth.service';
import { OperationsService } from '@core/services/operations.service';
import { NotificationService } from '../../../core/services/notification.service';
import { SharedModule } from '@shared/shared.module';
import moment from 'moment';

@Component({
  selector: 'nk-employees',
  standalone: true,
  imports: [SharedModule],
  template: `
    <!-- eslint-disable @angular-eslint/template/label-has-associated-control, @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <div class="employees-container animate-fade-in">
      <header class="page-header">
        <div class="header-main">
          <h1>Workforce Management</h1>
          <p>HR & Operations Portal / Employees</p>
        </div>
        <div class="header-actions">
          <button class="btn-primary" (click)="openAddModal()">
            <span class="material-icons-outlined">person_add</span>
            Add Employee
          </button>
        </div>
      </header>

      <div class="sub-nav-tabs">
        <button [class.active]="currentView === 'List'" (click)="currentView = 'List'">
          <span class="material-icons-outlined">list</span> <span>Employee List</span>
        </button>
        <button [class.active]="currentView === 'Attendance'" (click)="currentView = 'Attendance'">
          <span class="material-icons-outlined">calendar_today</span> <span>Attendance</span>
        </button>
      </div>

      <div class="main-content">
        <!-- Advanced Filters -->
        <div class="filter-panel card">
          <div class="filter-grid">            <div class="filter-group">
              <label>Search Employee</label>
              <div class="input-with-icon">
                <span class="material-icons-outlined">search</span>
                <input type="text" [(ngModel)]="searchQuery" placeholder="ID, Name, Aadhar..." (keyup)="loadEmployees()">
              </div>
            </div>            <div class="filter-group">
              <label>Deployment Site</label>
              <select [(ngModel)]="filterSiteId" (change)="loadEmployees()">
                <option value="">All Sites</option>
                <option *ngFor="let site of sites" [value]="site._id">{{site.siteName}}</option>
              </select>
            </div>            <div class="filter-group">
              <label>Exports</label>
              <div class="export-actions">
                <button class="btn-outline-sm" (click)="downloadReport('excel')">XLS</button>
                <button class="btn-outline-sm" (click)="downloadReport('pdf')">PDF</button>
              </div>
            </div>
          </div>
        </div>

        <!-- Employee List -->
        <div *ngIf="currentView === 'List'" class="view-content">
          <div class="table-card card">
            <div class="table-responsive">
              <table class="premium-table">
                <thead>
                  <tr>
                    <th>EMP ID</th>
                    <th>Name / Designation</th>
                    <th>DOJ</th>
                    <th>Site / Client</th>
                    <th>Status</th>
                    <th class="text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let emp of employees">
                    <td class="emp-id">{{emp.empCode}}</td>
                    <td>
                      <div class="user-cell">
                        <div class="avatar">
                          <img *ngIf="emp.avatar" [src]="emp.avatar" alt="Avatar" style="width:100%; height:100%; border-radius:inherit; object-fit:cover;">
                          <span *ngIf="!emp.avatar">{{emp.name[0]}}</span>
                        </div>
                        <div class="user-info">
                          <span class="name">{{emp.name}}</span>
                          <span class="subtext">{{emp.designation}}</span>
                        </div>
                      </div>
                    </td>
                    <td>{{emp.joiningDate | date:'mediumDate'}}</td>
                    <td>{{emp.siteId?.siteName || 'Not Assigned'}}</td>
                    <td>
                      <span class="badge" [class.badge-success]="emp.status === 'active'" [class.badge-warning]="emp.status !== 'active'">
                        {{emp.status}}
                      </span>
                    </td>
                    <td class="text-center">
                      <button class="icon-btn" (click)="viewEmployee(emp)"><span class="material-icons-outlined">visibility</span></button>
                      <button class="icon-btn" (click)="editEmployee(emp)"><span class="material-icons-outlined">edit</span></button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>      <!-- VIEW MODAL -->      <div class="modal-overlay" *ngIf="selectedEmployee" (click)="selectedEmployee = null">
        <div class="modal-container view-modal animate-fade-in" (click)="$event.stopPropagation()">
          <header class="view-header">
            <div class="view-profile-summary">
              <div class="view-avatar">
                <img *ngIf="selectedEmployee.avatar" [src]="selectedEmployee.avatar" alt="Avatar">
                <span *ngIf="!selectedEmployee.avatar">{{selectedEmployee.name[0]}}</span>
              </div>
              <div class="view-name-meta">
                <h2>{{selectedEmployee.name}}</h2>
                <div class="meta-row">
                  <span class="badge badge-primary">{{selectedEmployee.empCode}}</span>
                  <span class="divider">|</span>
                  <span>{{selectedEmployee.designation}}</span>
                </div>
              </div>
            </div>
            <button class="close-x" (click)="selectedEmployee = null">&times;</button>
          </header>

          <div class="modal-body view-body">
            <div class="view-section">
              <h3 class="section-label">Personal Information</h3>
              <div class="info-grid">                <div class="info-item">
                  <label>Mobile Number</label>
                  <span>{{selectedEmployee.phone}}</span>
                </div>                <div class="info-item">
                  <label>Email Address</label>
                  <span>{{selectedEmployee.email || 'Not Provided'}}</span>
                </div>                <div class="info-item">
                  <label>Date of Birth</label>
                  <span>{{(selectedEmployee.dob | date:'mediumDate') || 'N/A'}}</span>
                </div>                <div class="info-item">
                  <label>Gender</label>
                  <span class="capitalize">{{selectedEmployee.gender || 'N/A'}}</span>
                </div>
              </div>
            </div>

            <div class="view-section">
              <h3 class="section-label">Employment Details</h3>
              <div class="info-grid">                <div class="info-item">
                  <label>Division / Sector</label>
                  <span>{{selectedEmployee.division}} / {{selectedEmployee.sector}}</span>
                </div>                <div class="info-item">
                  <label>Joining Date</label>
                  <span>{{selectedEmployee.joiningDate | date:'longDate'}}</span>
                </div>                <div class="info-item">
                  <label>Deployment Site</label>
                  <span>{{selectedEmployee.siteId?.siteName || 'Not Assigned'}}</span>
                </div>                <div class="info-item">
                  <label>Employment Type</label>
                  <span class="capitalize">{{selectedEmployee.employmentType}}</span>
                </div>
              </div>
            </div>

            <div class="view-section">
              <h3 class="section-label">Statutory & Bank</h3>
              <div class="info-grid">                <div class="info-item">
                  <label>Aadhaar Number</label>
                  <span>{{selectedEmployee.aadhaar || 'N/A'}}</span>
                </div>                <div class="info-item">
                  <label>PAN Number</label>
                  <span>{{selectedEmployee.pan || 'N/A'}}</span>
                </div>                <div class="info-item">
                  <label>Bank Name</label>
                  <span>{{selectedEmployee.bankDetails?.bankName || 'N/A'}}</span>
                </div>                <div class="info-item">
                  <label>Account Number</label>
                  <span>{{selectedEmployee.bankDetails?.accountNumber || 'N/A'}}</span>
                </div>
              </div>
            </div>
          </div>

          <footer class="modal-footer view-footer">
            <button class="btn-secondary" (click)="selectedEmployee = null">Close</button>
            <div class="spacer"></div>
            <button class="btn-primary" (click)="editEmployee(selectedEmployee); selectedEmployee = null">
              <span class="material-icons-outlined" style="font-size: 18px;">edit</span>
              Edit Employee
            </button>
          </footer>
        </div>
      </div>      <!-- ONBOARDING MODAL -->      <div class="modal-overlay" *ngIf="showAddModal" (click)="closeModal()">
        <div class="modal-container" (click)="$event.stopPropagation()">
          <header class="modal-header">
            <div>
              <h2>{{isEditing ? 'Edit Employee' : 'Employee Onboarding'}}</h2>
              <p>Step {{onboardingTab === 'Personal' ? 1 : onboardingTab === 'Statutory' ? 2 : 3}} of 3</p>
            </div>
            <button class="close-x" (click)="closeModal()">&times;</button>
          </header>
          
          <div class="modal-tabs">
            <button [class.active]="onboardingTab === 'Personal'" (click)="onboardingTab = 'Personal'">1. Personal</button>
            <button [class.active]="onboardingTab === 'Statutory'" (click)="onboardingTab = 'Statutory'">2. Statutory</button>
            <button [class.active]="onboardingTab === 'Salary'" (click)="onboardingTab = 'Salary'">3. Salary</button>
          </div>

          <div class="modal-body">
            <!-- TAB 1: PERSONAL -->
            <div *ngIf="onboardingTab === 'Personal'" class="tab-content animate-fade-in">
              <div class="form-grid">                <div class="form-group">
                  <label>Full Name</label>
                  <input type="text" [(ngModel)]="newEmp.name">
                </div>                <div class="form-group">
                  <label>Mobile Number</label>
                  <input type="text" [(ngModel)]="newEmp.phone">
                </div>                <div class="form-group">
                  <label>Designation</label>
                  <input type="text" [(ngModel)]="newEmp.designation">
                </div>                <div class="form-group">
                  <label>Deployment Site</label>
                  <select [(ngModel)]="newEmp.siteId">
                    <option *ngFor="let site of sites" [value]="site._id">{{site.siteName}}</option>
                  </select>
                </div>                <div class="form-group">
                   <label>Division</label>
                   <select [(ngModel)]="newEmp.division">
                      <option value="IT">IT</option>
                      <option value="NonIT">Non-IT</option>
                   </select>
                </div>                <div class="form-group">
                   <label>Sector</label>
                   <select [(ngModel)]="newEmp.sector">
                      <option value="Security">Security</option>
                      <option value="Facility">Facility Management</option>
                      <option value="Transport">Transport</option>
                      <option value="Staffing">Staffing / ITES</option>
                      <option value="Software">Software Development</option>
                   </select>
                </div>                <div class="form-group">
                   <label>Grade / Category</label>
                   <select [(ngModel)]="newEmp.grade">
                      <option value="unskilled">Unskilled</option>
                      <option value="semi_skilled">Semi-Skilled</option>
                      <option value="skilled">Skilled</option>
                      <option value="highly_skilled">Highly Skilled</option>
                      <option value="trainee">Trainee / Intern</option>
                   </select>
                </div>                <div class="form-group">
                   <label>Employment Type</label>
                   <select [(ngModel)]="newEmp.employmentType">
                      <option value="permanent">Permanent</option>
                      <option value="contractual">Contractual</option>
                      <option value="third_party">Third Party</option>
                      <option value="intern">Intern</option>
                   </select>
                </div>                <div class="form-group">
                   <label>Joining Date</label>
                   <input type="date" [(ngModel)]="newEmp.joiningDate">
                </div>
              </div>
            </div>

            <!-- TAB 2: STATUTORY -->
            <div *ngIf="onboardingTab === 'Statutory'" class="tab-content animate-fade-in">              <div class="form-grid">                <div class="form-group"><label>Aadhaar</label><input type="text" [(ngModel)]="newEmp.aadhaar"></div>                <div class="form-group"><label>PAN</label><input type="text" [(ngModel)]="newEmp.pan"></div>                <div class="form-group"><label>UAN</label><input type="text" [(ngModel)]="newEmp.uan"></div>
                <div class="form-group"><label>ESIC No</label><input type="text" [(ngModel)]="newEmp.esicNumber"></div>                <div class="form-group full-width"><h4 class="section-title">Bank Details</h4></div>                <div class="form-group"><label>Bank Name</label><input type="text" [(ngModel)]="newEmp.bankDetails.bankName"></div>                <div class="form-group"><label>Account No</label><input type="text" [(ngModel)]="newEmp.bankDetails.accountNumber"></div>
                <div class="form-group"><label>IFSC Code</label><input type="text" [(ngModel)]="newEmp.bankDetails.ifscCode"></div>
              </div>
            </div>

            <!-- TAB 3: SALARY -->
            <div *ngIf="onboardingTab === 'Salary'" class="tab-content animate-fade-in">              <div class="form-grid">                <div class="form-group"><label>Basic Salary (₹)</label><input type="number" [(ngModel)]="newEmp.basic"></div>                <div class="form-group"><label>HRA (₹)</label><input type="number" [(ngModel)]="newEmp.hra"></div>                <div class="form-group"><label>Special Allowance (₹)</label><input type="number" [(ngModel)]="newEmp.specialAllowance"></div>
                <div class="form-group"><label>CTC (Monthly)</label><input type="number" [(ngModel)]="newEmp.ctc"></div>
                
                <div class="form-group full-width checkbox-group">
                  <label><input type="checkbox" [(ngModel)]="newEmp.pfApplicable"> EPF Contribution</label>
                  <label><input type="checkbox" [(ngModel)]="newEmp.esiApplicable"> ESIC Contribution</label>
                  <label><input type="checkbox" [(ngModel)]="newEmp.ptApplicable"> Professional Tax</label>
                </div>
              </div>
            </div>
          </div>

          <footer class="modal-footer">
            <button class="btn-secondary" (click)="closeModal()">Cancel</button>
            <div class="spacer"></div>
            <button class="btn-primary" (click)="saveEmployee()">{{isEditing ? 'Update Employee' : 'Complete Onboarding'}}</button>
          </footer>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .employees-container { padding: 24px; background: #f7f8fc; min-height: 100vh; }
    .page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
    .header-main h1 { font-size: 26px; font-weight: 800; color: #1a1d2e; margin: 0; }
    .header-main p { color: #8a90a8; margin: 4px 0 0; }

    .btn-primary { background: #2D2580; color: #fff; border: none; padding: 10px 20px; border-radius: 8px; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 8px; }
    .btn-secondary { background: #e2e6f0; color: #4a4f6a; border: none; padding: 10px 20px; border-radius: 8px; font-weight: 700; cursor: pointer; }
    
    .card { background: #fff; border-radius: 12px; border: 1px solid #e2e6f0; box-shadow: 0 1px 3px rgba(0,0,0,0.05); }
    .filter-panel { padding: 20px; margin-bottom: 20px; }
    .filter-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 20px; align-items: flex-end; }
    .filter-group label { display: block; font-size: 11px; font-weight: 800; color: #8a90a8; text-transform: uppercase; margin-bottom: 6px; }
    .filter-group input, .filter-group select { width: 100%; padding: 10px; border: 1px solid #e2e6f0; border-radius: 6px; }

    .premium-table { width: 100%; border-collapse: collapse; }
    .premium-table th { background: #f7f8fc; padding: 12px 16px; text-align: left; font-size: 11px; color: #4a4f6a; text-transform: uppercase; border-bottom: 1px solid #e2e6f0; }
    .premium-table td { padding: 12px 16px; border-bottom: 1px solid #e2e6f0; font-size: 14px; }
    
    .user-cell { display: flex; align-items: center; gap: 12px; }
    .avatar { width: 36px; height: 36px; background: #eeedfe; color: #2D2580; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-weight: 800; }
    
    .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 1000; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(4px); }
    .modal-container { background: #fff; width: 800px; border-radius: 16px; overflow: hidden; display: flex; flex-direction: column; }
    .modal-header { padding: 24px 30px; border-bottom: 1px solid #e2e6f0; display: flex; justify-content: space-between; align-items: center; }
    .modal-header h2 { margin: 0; color: #2D2580; }
    .modal-tabs { display: flex; background: #f7f8fc; border-bottom: 1px solid #e2e6f0; }
    .modal-tabs button { flex: 1; padding: 16px; border: none; background: none; font-weight: 700; color: #8a90a8; cursor: pointer; border-bottom: 3px solid transparent; }
    .modal-tabs button.active { color: #2D2580; border-bottom-color: #2D2580; background: #fff; }
    
    .modal-body { padding: 30px; max-height: 60vh; overflow-y: auto; }
    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
    .form-group label { display: block; font-size: 12px; font-weight: 700; margin-bottom: 6px; }
    .form-group input, .form-group select { width: 100%; padding: 12px; border: 1px solid #e2e6f0; border-radius: 8px; }
    .full-width { grid-column: 1 / -1; }
    .section-title { color: #2D2580; margin: 10px 0; border-bottom: 1px dashed #e2e6f0; padding-bottom: 5px; }

    .modal-footer { padding: 20px 30px; border-top: 1px solid #e2e6f0; display: flex; align-items: center; background: #f7f8fc; }
    .spacer { flex: 1; }
    .close-x { background: none; border: none; font-size: 28px; color: #8a90a8; cursor: pointer; }
    .checkbox-group { display: flex; flex-direction: column; gap: 10px; background: #eeedfe; padding: 15px; border-radius: 8px; }
    
    /* View Modal Styles */
    .view-modal { max-width: 900px; width: 90%; }
    .view-header { padding: 30px; background: linear-gradient(135deg, #2D2580, #1a1550); color: #fff; display: flex; justify-content: space-between; align-items: center; border-bottom: none; }
    .view-profile-summary { display: flex; align-items: center; gap: 24px; }
    .view-avatar { width: 80px; height: 80px; background: rgba(255,255,255,0.2); border: 3px solid rgba(255,255,255,0.3); border-radius: 20px; display: flex; align-items: center; justify-content: center; font-size: 32px; font-weight: 800; overflow: hidden; }
    .view-avatar img { width: 100%; height: 100%; object-fit: cover; }
    .view-name-meta h2 { margin: 0; font-size: 24px; font-weight: 800; }
    .meta-row { display: flex; align-items: center; gap: 12px; margin-top: 4px; opacity: 0.9; font-size: 14px; }
    .divider { opacity: 0.5; }
    .view-header .close-x { color: #fff; opacity: 0.7; transition: opacity 0.2s; }
    .view-header .close-x:hover { opacity: 1; }

    .view-body { padding: 30px; display: grid; gap: 30px; }
    .view-section { border-bottom: 1px solid #f0f2f8; padding-bottom: 20px; }
    .view-section:last-child { border-bottom: none; }
    .section-label { font-size: 12px; font-weight: 800; color: #2D2580; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 16px; display: flex; align-items: center; gap: 8px; }
    .section-label::after { content: ''; height: 1px; flex: 1; background: #f0f2f8; }
    
    .info-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 20px; }
    .info-item label { display: block; font-size: 11px; font-weight: 600; color: #8a90a8; text-transform: uppercase; margin-bottom: 4px; }
    .info-item span { display: block; font-size: 15px; font-weight: 600; color: #1a1d2e; }
    .capitalize { text-transform: capitalize; }
    
    .view-footer { background: #fff; border-top: 1px solid #f0f2f8; }

    .animate-fade-in { animation: fadeIn 0.3s; }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
  `]
})
export class EmployeesComponent implements OnInit {
  currentView: 'List' | 'Attendance' = 'List';
  searchQuery: string = '';
  filterSiteId: string = '';
  showAddModal = false;
  onboardingTab: 'Personal' | 'Statutory' | 'Salary' = 'Personal';
  isEditing = false;
  isProfileMode = false;
  
  employees: any[] = [];
  sites: any[] = [];
  newEmp: any = { bankDetails: {}, salary: {} };
  selectedEmployee: any = null;

  constructor(
    private hr: HrService, 
    private ops: OperationsService,
    private notify: NotificationService,
    private router: Router,
    private auth: AuthService
  ) {}
  
  ngOnInit() { 
    this.isProfileMode = this.router.url.includes('/profile');
    if (this.isProfileMode) {
      this.loadMyProfile();
    } else {
      this.loadEmployees(); 
      this.loadSites();
    }
  }

  loadMyProfile() {
    const user = this.auth.currentUser;
    if (user && user.employeeId) {
      this.hr.getEmployee(user.employeeId).subscribe({
        next: res => {
          this.selectedEmployee = res.employee;
          // If we are in profile mode and it's an employee, they might not need to see the list
          this.employees = [res.employee];
        },
        error: _err => this.notify.error('Profile Error', 'Could not load your profile details.')
      });
    } else if (user) {
      // If user has no employeeId but is logged in (e.g. mock admin)
      this.notify.warning('Profile Link', 'No employee record linked to your user account.');
    }
  }
  
  loadEmployees() {
    this.hr.getEmployees({ search: this.searchQuery, siteId: this.filterSiteId }).subscribe({
      next: res => this.employees = res.employees || [],
      error: _err => this.notify.error('Failed to load employees', _err.error?.error || 'Unknown error')
    });
  }

  loadSites() {
    this.ops.getSites().subscribe(res => this.sites = res.sites || []);
  }

  openAddModal() {
    this.isEditing = false;
    this.newEmp = {
      division: 'NonIT',
      sector: 'Security',
      status: 'active',
      grade: 'unskilled',
      employmentType: 'permanent',
      bankDetails: {},
      joiningDate: moment().format('YYYY-MM-DD'),
      pfApplicable: true,
      esiApplicable: true,
      ptApplicable: true
    };
    this.onboardingTab = 'Personal';
    this.showAddModal = true;
  }

  editEmployee(emp: any) {
    this.isEditing = true;
    this.newEmp = JSON.parse(JSON.stringify(emp));
    if (!this.newEmp.bankDetails) this.newEmp.bankDetails = {};
    if (this.newEmp.joiningDate) this.newEmp.joiningDate = this.newEmp.joiningDate.split('T')[0];
    this.onboardingTab = 'Personal';
    this.showAddModal = true;
  }

  closeModal() { this.showAddModal = false; }

  saveEmployee() {
    // Validate required fields locally
    if (!this.newEmp.name || !this.newEmp.phone || !this.newEmp.designation || !this.newEmp.joiningDate) {
      this.notify.warning('Missing Fields', 'Please fill all required personal details.');
      return;
    }

    const obs = this.isEditing ? 
      this.hr.updateEmployee(this.newEmp._id, this.newEmp) : 
      this.hr.createEmployee(this.newEmp);

    obs.subscribe({
      next: () => {
        this.notify.success(this.isEditing ? 'Employee Updated' : 'Employee Onboarded');
        this.loadEmployees();
        this.closeModal();
      },
      error: err => {
        const msg = err.error?.errors ? err.error.errors.map((e:any) => e.msg).join(', ') : (err.error?.error || 'Action failed');
        this.notify.error('Error', msg);
      }
    });
  }

  viewEmployee(emp: any) {
    this.selectedEmployee = emp;
  }
  downloadReport(_format: string) { /* ... */ }
}
