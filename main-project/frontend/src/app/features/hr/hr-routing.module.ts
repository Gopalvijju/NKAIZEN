import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { EmployeesComponent }      from './employees/employees.component';
import { AttendanceComponent }     from './attendance/attendance.component';
import { HelplineComponent }       from './helpline/helpline.component';
import { HiringComponent }         from './hiring/hiring.component';
import { HrLoansComponent }        from './loans/hr-loans.component';
import { RequisitionsComponent }   from './requisitions/requisitions.component';
import { ProjectHistoryComponent } from './project-history/project-history.component';

import { RoleGuard } from '@core/guards/role.guard';

const HR_ADMIN_ROLES = ['admin', 'super_admin', 'master', 'hr_mgr'];
const SALES_ROLES    = ['admin', 'super_admin', 'master', 'manager', 'sales_mgr'];

const routes: Routes = [
  { path: '', redirectTo: 'employees', pathMatch: 'full' },

  // HR staff routes
  { path: 'employees',      component: EmployeesComponent,      canActivate: [RoleGuard], data: { roles: HR_ADMIN_ROLES } },
  { path: 'attendance',     component: AttendanceComponent,      canActivate: [RoleGuard], data: { roles: HR_ADMIN_ROLES } },
  { path: 'helpline',       component: HelplineComponent,        canActivate: [RoleGuard], data: { roles: [...HR_ADMIN_ROLES, 'employee'] } },
  { path: 'hiring',         component: HiringComponent,          canActivate: [RoleGuard], data: { roles: HR_ADMIN_ROLES } },
  { path: 'loans',          component: HrLoansComponent,         canActivate: [RoleGuard], data: { roles: HR_ADMIN_ROLES } },

  // Sales team routes
  { path: 'requisitions',   component: RequisitionsComponent,    canActivate: [RoleGuard], data: { roles: [...SALES_ROLES, ...HR_ADMIN_ROLES] } },

  // Employee self-service
  { path: 'profile',        component: EmployeesComponent },
  { path: 'project-history',component: ProjectHistoryComponent,  canActivate: [RoleGuard], data: { roles: ['employee', ...HR_ADMIN_ROLES] } },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class HrRoutingModule { }
