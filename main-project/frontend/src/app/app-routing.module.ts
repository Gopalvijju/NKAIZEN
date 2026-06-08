import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from './core/guards/auth.guard';
import { RoleGuard } from './core/guards/role.guard';
import { FaceAdminComponent } from './admin/face-admin.component';
import { SsoCompleteComponent } from './features/auth/sso-complete.component';
import { SsoSettingsComponent } from './features/admin/sso/sso-settings.component';
import { BiDashboardComponent } from './features/analytics/bi-dashboard.component';

const routes: Routes = [
  { path: '', redirectTo: '/dashboard', pathMatch: 'full' },
  {
    path: 'login',
    loadChildren: () => import('./features/auth/auth.module').then(m => m.AuthModule)
  },
  { path: 'welcome', loadChildren: () => import('./features/home/home.module').then(m => m.HomeModule), canActivate: [AuthGuard] },
  { path: 'reminders', loadChildren: () => import('./features/reminders/reminders.module').then(m => m.RemindersModule), canActivate: [AuthGuard] },
  {
    path: 'dashboard',
    loadChildren: () => import('./features/dashboard/dashboard.module').then(m => m.DashboardModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'crm',
    loadChildren: () => import('./features/crm/crm.module').then(m => m.CrmModule),
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['admin', 'manager', 'super_admin', 'master', 'sales_mgr'] }
  },
  {
    path: 'hr',
    loadChildren: () => import('./features/hr/hr.module').then(m => m.HrModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'payroll',
    loadChildren: () => import('./features/payroll/payroll.module').then(m => m.PayrollModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'operations',
    loadChildren: () => import('./features/operations/operations.module').then(m => m.OperationsModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'finance',
    loadChildren: () => import('./features/finance/finance.module').then(m => m.FinanceModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'reports',
    loadChildren: () => import('./features/reports/reports.module').then(m => m.ReportsModule),
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['admin', 'super_admin', 'master'] }
  },
  {
    path: 'compliance',
    loadChildren: () => import('./features/compliance/compliance.module').then(m => m.ComplianceModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'ai',
    loadChildren: () => import('./features/ai-assistant/ai-assistant.module').then(m => m.AiAssistantModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'me',
    loadChildren: () => import('./features/me/me.module').then(m => m.MeModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'recruitment',
    loadChildren: () => import('./features/recruitment/recruitment.module').then(m => m.RecruitmentModule),
    canActivate: [AuthGuard, RoleGuard],
    data: { roles: ['admin', 'super_admin', 'master', 'hr_mgr'] }
  },
  {
    path: 'reimbursements',
    loadChildren: () => import('./features/reimbursements/reimbursements.module').then(m => m.ReimbursementsModule),
    canActivate: [AuthGuard]
  },
  {
    path: 'register',
    loadChildren: () => import('./features/onboarding/onboarding.module').then(m => m.OnboardingModule)
  },
  {
    path: 'admin/companies',
    loadChildren: () => import('./features/admin/companies/companies.module').then(m => m.CompaniesModule),
    canActivate: [AuthGuard]
  },
  { path: 'sso-complete', component: SsoCompleteComponent },
  { path: 'analytics', component: BiDashboardComponent, canActivate: [AuthGuard, RoleGuard], data: { roles: ['master','super_admin','admin','hr_mgr','ceo','finance_mgr'] } },
  { path: 'admin/sso', component: SsoSettingsComponent, canActivate: [AuthGuard, RoleGuard], data: { roles: ['master','super_admin','admin'] } },
  { path: 'admin/face', component: FaceAdminComponent, canActivate: [AuthGuard, RoleGuard], data: { roles: ['admin','super_admin'] } },
  { path: '**', redirectTo: '/dashboard' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes, { scrollPositionRestoration: 'enabled' })],
  exports: [RouterModule]
})
export class AppRoutingModule {}
