import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { MeDashboardComponent }  from './dashboard/me-dashboard.component';
import { PayslipsComponent }     from './payslips/payslips.component';
import { LeaveComponent }        from './leave/leave.component';
import { MeAttendanceComponent } from './attendance/attendance.component';
import { DocumentsComponent }    from './documents/documents.component';
import { ChangePasswordComponent } from './change-password/change-password.component';

const routes: Routes = [
  { path: '',                component: MeDashboardComponent },
  { path: 'payslips',        component: PayslipsComponent },
  { path: 'leave',           component: LeaveComponent },
  { path: 'attendance',      component: MeAttendanceComponent },
  { path: 'documents',       component: DocumentsComponent },
  { path: 'change-password', component: ChangePasswordComponent },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class MeRoutingModule {}
