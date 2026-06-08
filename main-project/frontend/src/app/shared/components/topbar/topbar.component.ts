/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, EventEmitter, Output, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '@core/services/auth.service';
import { ComplianceService } from '@core/services/compliance.service';
import { SelectionService, Division } from '@core/services/selection.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'nk-topbar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <header class="topbar">
      <div class="left-section">
        <button class="menu-btn" (click)="toggleSidebar.emit()">
          <span class="material-icons-outlined">menu</span>
        </button>

        <!-- Platform is scoped to Non-IT only. IT/Unified switching is paused;
             the IT-sector toggle caused broken filtering when switched. -->
        <div class="sector-badge">Non-IT Division</div>
      </div>

      <div class="topbar-title">
        <span class="page-title">{{pageTitle}}</span>
        <span class="page-date">· {{today | date:'mediumDate'}}</span>
      </div>

      <div class="topbar-actions">
        <button class="alert-pill danger" *ngIf="overdueCount > 0" (click)="goTo('/compliance')">
          <span class="material-icons-outlined">warning</span>
          {{overdueCount}} Alerts
        </button>
        <button class="alert-pill warn" *ngIf="complianceDue > 0" (click)="goTo('/compliance')">
          <span class="material-icons-outlined">event</span>
          Compliance Due
        </button>
        <button class="ai-btn" (click)="goTo('/ai')">
          <span class="material-icons-outlined">auto_awesome</span>
          Ask AI
        </button>

        <!-- Quick Action Menu -->
        <div class="quick-action-dropdown" [class.open]="showQuickMenu">
          <button class="action-trigger" (click)="showQuickMenu = !showQuickMenu">
            <span class="material-icons-outlined">add_circle</span>
            Quick Action
          </button>
          
          <div class="dropdown-menu" *ngIf="showQuickMenu">
            <div class="menu-category" *ngFor="let cat of filteredActions">
              <div class="category-header">{{cat.category}}</div>
              <button class="menu-item" *ngFor="let item of cat.items" (click)="performAction(item)">
                <span class="material-icons-outlined">{{item.icon}}</span>
                {{item.label}}
              </button>
            </div>
          </div>
        </div>

        <div class="user-avatar" [title]="authService.currentUser?.name || ''">
          {{userInitials}}
        </div>
      </div>
    </header>
  `,
  styleUrls: ['./topbar.component.scss']
})
export class TopbarComponent implements OnInit {
  @Output() toggleSidebar = new EventEmitter<void>();

  today = new Date();
  pageTitle = 'Dashboard';
  overdueCount = 0;
  complianceDue = 0;
  showQuickMenu = false;

  private allActions = [
    { 
      category: 'HR & People', 
      items: [
        { label: 'Register Employee', icon: 'person_add', route: '/hr/employees' },
        { label: 'Mark Attendance', icon: 'how_to_reg', route: '/hr/attendance' }
      ]
    },
    { 
      category: 'CRM & Sales', 
      items: [
        { label: 'New Lead/Deal', icon: 'add_business', route: '/crm/pipeline' },
        { label: 'Create Contract', icon: 'history_edu', route: '/crm/dashboard' }
      ]
    },
    { 
      category: 'Operations', 
      items: [
        { label: 'C2 War Room (Live)', icon: 'radar', route: '/operations/war-room' },
        { label: 'Add New Site', icon: 'add_location_alt', route: '/operations/sites' },
        { label: 'Manage Roster', icon: 'event_note', route: '/operations/roster' },
        { label: 'Asset Intake', icon: 'inventory', route: '/operations/it' },
        { label: 'Check SSLG Status', icon: 'verified', route: '/operations/sslg' }
      ]
    },
    { 
      category: 'Finance', 
      items: [
        { label: 'Run Payroll', icon: 'payments', route: '/payroll/run' },
        { label: 'Generate Invoice', icon: 'receipt_long', route: '/crm/dashboard' }
      ]
    }
  ];

  constructor(
    public authService: AuthService,
    private complianceService: ComplianceService,
    private selectionService: SelectionService,
    private router: Router
  ) {}

  ngOnInit() {
    this.complianceService.getDashboard().subscribe(data => {
      this.overdueCount = data.overdue || 0;
      this.complianceDue = data.dueSoon7 || 0;
    });

    this.router.events.subscribe(() => {
      const url = this.router.url;
      if (url.includes('dashboard')) this.pageTitle = 'Executive Dashboard';
      else if (url.includes('crm')) this.pageTitle = 'CRM';
      else if (url.includes('payroll')) this.pageTitle = 'Payroll';
      else if (url.includes('hr')) this.pageTitle = 'HR & People';
      else if (url.includes('operations')) this.pageTitle = 'Operations';
      else if (url.includes('finance')) this.pageTitle = 'Finance';
      else if (url.includes('compliance')) this.pageTitle = 'Compliance';
      else if (url.includes('ai')) this.pageTitle = 'AI Assistant';
    });

    // Default selection for users locked to one division
    const user = this.authService.currentUser;
    if (user && user.division !== 'Both' && !this.canSwitchDivisions) {
      this.selectionService.setDivision(user.division as Division);
    }
  }

  get canSwitchDivisions(): boolean {
    const user = this.authService.currentUser;
    if (!user) return false;
    const isPrivileged = ['super_admin', 'master', 'hr_admin', 'hr_mgr', 'manager'].includes(user.role);
    return user.division === 'Both' || isPrivileged;
  }

  get activeDivision(): Division {
    return this.selectionService.activeDivision;
  }

  setDivision(div: Division): void {
    this.selectionService.setDivision(div);
  }

  get userInitials(): string {
    return (this.authService.currentUser?.name || '').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  }

  get filteredActions() {
    return this.allActions; // Unified list for "full scale" task access
  }

  performAction(item: any) {
    this.showQuickMenu = false;
    this.router.navigate([item.route]);
  }

  goTo(path: string): void { this.router.navigate([path]); }
}
