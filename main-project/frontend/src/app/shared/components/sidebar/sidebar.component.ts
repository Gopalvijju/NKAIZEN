import { Component, Input, OnInit, OnDestroy } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '@core/services/auth.service';
import { SelectionService, Division } from '@core/services/selection.service';
import { Subscription } from 'rxjs';
import { CommonModule } from '@angular/common';

interface NavItem {
  label: string;
  icon: string;
  route: string;
  badge?: string;
  badgeType?: 'danger' | 'info';
  roles?: string[];
  division?: Division;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

@Component({
  selector: 'nk-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <!-- eslint-disable @angular-eslint/template/label-has-associated-control, @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <aside class="sidebar" [class.collapsed]="collapsed">
      <div class="sb-brand">
        <div class="sb-logo">NK</div>
        <span class="sb-title" *ngIf="!collapsed">NKAIZEN</span>
        <span class="sb-version" *ngIf="!collapsed">v2.0</span>
      </div>

      <nav class="sb-nav">
        <div *ngFor="let section of filteredSections">
          <div class="sb-section" *ngIf="!collapsed && section.items.length > 0">{{section.title}}</div>          <a *ngFor="let item of section.items"
             (click)="navigate(item.route)"
             [class.active]="router.url.startsWith(item.route)"
             class="sb-item"
             [title]="item.label">
            <span class="material-icons-outlined sb-icon">{{item.icon}}</span>
            <span class="sb-label" *ngIf="!collapsed">{{item.label}}</span>
            <span class="sb-badge" [class]="item.badgeType" *ngIf="item.badge && !collapsed">{{item.badge}}</span>
          </a>
        </div>
      </nav>

      <div class="sb-footer" *ngIf="!collapsed">
        <div class="sb-user">
          <div class="sb-avatar">{{userInitials}}</div>
          <div class="sb-user-info">
            <div class="sb-user-name">{{authService.currentUser?.name}}</div>
            <div class="sb-user-role">{{authService.currentUser?.role | titlecase}}</div>
          </div>
        </div>
        <button class="sb-logout" (click)="logout()">
          <span class="material-icons-outlined">logout</span>
        </button>
      </div>
    </aside>
  `,
  styleUrls: ['./sidebar.component.scss']
})
export class SidebarComponent implements OnInit, OnDestroy {
  @Input() collapsed = false;
  private sub = new Subscription();

  private rawSections: NavSection[] = [
    {
      title: 'Core Operations',
      items: [
        { label: 'Dashboard', icon: 'dashboard', route: '/dashboard' },
        { label: 'CRM Hub', icon: 'business', route: '/crm', roles: ['admin', 'manager', 'super_admin', 'sales_mgr'], division: 'Non-IT' },
        { label: 'Project Management', icon: 'settings_suggest', route: '/operations/projects', roles: ['admin', 'manager', 'super_admin', 'sales_mgr'], division: 'Non-IT' },
        { label: 'SSLG Hub', icon: 'verified', route: '/operations/sslg', badge: 'New', badgeType: 'info', roles: ['admin', 'manager', 'super_admin'], division: 'Non-IT' },
        { label: 'HR & Workforce', icon: 'groups', route: '/hr', roles: ['admin', 'manager', 'super_admin', 'hr_mgr'], division: 'Non-IT' },
        { label: 'Helpline Queries', icon: 'support_agent', route: '/hr/helpline', roles: ['admin', 'super_admin', 'hr_mgr'], division: 'Non-IT' }
      ]
    },
    {
      title: 'HR Management',
      items: [
        { label: 'Recruitment', icon: 'person_search', route: '/recruitment', roles: ['super_admin', 'master', 'admin', 'hr_mgr'], division: 'Non-IT' },
        { label: 'Hiring Process', icon: 'work', route: '/hr/hiring', roles: ['super_admin', 'master', 'admin', 'hr_mgr'], division: 'Non-IT' },
        { label: 'Employee Loans', icon: 'account_balance_wallet', route: '/hr/loans', roles: ['super_admin', 'master', 'admin', 'hr_mgr'], division: 'Non-IT' }
      ]
    },
    {
      title: 'Operations & Fleet',
      items: [
        { label: 'Incident Reports', icon: 'report_problem', route: '/operations/incidents', roles: ['admin', 'manager', 'super_admin'], division: 'Non-IT' },
        { label: 'Asset Tracker', icon: 'inventory_2', route: '/operations/assets', roles: ['admin', 'manager', 'super_admin'], division: 'Non-IT' },
        { label: 'Fleet Hub', icon: 'local_shipping', route: '/operations/fleet', roles: ['admin', 'manager', 'super_admin'], division: 'Non-IT' }
      ]
    },
    {
      title: 'Sales',
      items: [
        { label: 'Raise HR Requirement', icon: 'assignment', route: '/hr/requisitions', roles: ['super_admin', 'master', 'admin', 'manager', 'sales_mgr'], division: 'Non-IT' }
      ]
    },
    {
      title: 'Financials',
      items: [
        { label: 'Payroll', icon: 'payments', route: '/payroll', roles: ['admin', 'super_admin', 'hr_mgr'], division: 'Non-IT' },
        { label: 'Expense Claims', icon: 'receipt', route: '/reimbursements', roles: ['admin', 'super_admin', 'finance_mgr', 'hr_mgr'], division: 'Non-IT' },
        { label: 'Compliance', icon: 'gavel', route: '/compliance', roles: ['admin', 'group_finance', 'finance_mgr', 'it_finance', 'super_admin'], badge: 'Due', badgeType: 'danger', division: 'Non-IT' },
        { label: 'Finance', icon: 'account_balance', route: '/finance', roles: ['admin', 'group_finance', 'finance_mgr', 'it_finance', 'super_admin'], division: 'Non-IT' }
      ]
    },
    {
      title: 'Reports',
      items: [
        { label: 'All Reports', icon: 'bar_chart', route: '/reports', roles: ['admin', 'super_admin', 'master'], division: 'Non-IT' }
      ]
    },
    {
      title: 'Self Service',
      items: [
        { label: 'My Dashboard', icon: 'person', route: '/me', roles: ['employee'] },
        { label: 'My Payslips', icon: 'receipt_long', route: '/me/payslips', roles: ['employee'], division: 'Non-IT' },
        { label: 'Leave & Attendance', icon: 'event_note', route: '/me/leave', roles: ['employee'], division: 'Non-IT' },
        { label: 'My Attendance', icon: 'schedule', route: '/me/attendance', roles: ['employee'], division: 'Non-IT' },
        { label: 'My Documents', icon: 'folder_open', route: '/me/documents', roles: ['employee'], division: 'Non-IT' },
        { label: 'Expense Claims', icon: 'receipt', route: '/reimbursements', roles: ['employee'], division: 'Non-IT' },
        { label: 'HR Help Request', icon: 'contact_support', route: '/hr/helpline', roles: ['employee'], division: 'Non-IT' }
      ]
    },
    {
      title: 'Tools & AI',
      items: [
        { label: 'AI Assistant', icon: 'smart_toy', route: '/ai', badge: 'AI', badgeType: 'info' }
      ]
    }
  ];

  filteredSections: NavSection[] = [];

  constructor(
    public authService: AuthService,
    private selectionService: SelectionService,
    public router: Router
  ) {}

  ngOnInit() {
    this.sub.add(
      this.selectionService.activeDivision$.subscribe(() => this.updateMenu())
    );
    this.sub.add(
      this.authService.currentUser$.subscribe(() => this.updateMenu())
    );
  }

  ngOnDestroy() { this.sub.unsubscribe(); }

  private updateMenu() {
    const user = this.authService.currentUser;
    const activeDiv = this.selectionService.activeDivision;

    if (!user) {
      this.filteredSections = [];
      return;
    }

    // Role check for full visibility (Master, Admin, Manager)
    const isAdmin = ['super_admin', 'master', 'admin', 'hr_mgr', 'manager', 'sales_mgr', 'group_finance', 'finance_mgr', 'it_finance'].includes(user.role);
    const isEmployee = user.role === 'employee';

    this.filteredSections = this.rawSections.map(section => ({
      ...section,
      items: section.items.filter(item => {
        // 1. Division Filtering (Strict Isolation)
        if (item.division && item.division !== activeDiv) {
          return false;
        }

        // 2. Route-based IT isolation only. Previously this also hid any item
        //    whose label contained the letters "IT" — which wrongly removed
        //    "Recruitment" and similar. Match the dedicated IT ops route only.
        if (activeDiv === 'Non-IT' && item.route.startsWith('/operations/it')) {
          return false;
        }

        // 3. RBAC Filter:
        if (item.roles) {
          if (!item.roles.includes(user.role) && !isAdmin) return false;
        }

        // 4. Employee Specific View
        if (isEmployee) {
          // Employees only see Self Service, Tools & AI sections (plus Dashboard from Core Operations)
          const employeeAllowedSections = ['Self Service', 'Tools & AI'];
          if (!employeeAllowedSections.includes(section.title) && item.label !== 'Dashboard') return false;
        }

        return true;
      })
    })).filter(s => s.items.length > 0);
  }

  get userInitials(): string {
    const name = this.authService.currentUser?.name || '';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  }

  logout(): void { this.authService.logout(); }

  navigate(route: string): void {
    this.router.navigate([route]);
  }
}
