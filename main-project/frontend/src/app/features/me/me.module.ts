import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SharedModule } from '@shared/shared.module';
import { MeRoutingModule } from './me-routing.module';

import { MeDashboardComponent }  from './dashboard/me-dashboard.component';
import { PayslipsComponent }     from './payslips/payslips.component';
import { LeaveComponent }        from './leave/leave.component';
import { MeAttendanceComponent } from './attendance/attendance.component';
import { DocumentsComponent }    from './documents/documents.component';
import { ChangePasswordComponent } from './change-password/change-password.component';

@NgModule({
  declarations: [],
  imports: [
    CommonModule,
    SharedModule,
    MeRoutingModule,
    MeDashboardComponent,
    PayslipsComponent,
    LeaveComponent,
    MeAttendanceComponent,
    DocumentsComponent,
    ChangePasswordComponent,
  ]
})
export class MeModule {}
