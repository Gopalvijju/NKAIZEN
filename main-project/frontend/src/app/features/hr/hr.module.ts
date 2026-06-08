import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SharedModule } from '@shared/shared.module';
import { HrRoutingModule } from './hr-routing.module';

import { EmployeesComponent }      from './employees/employees.component';
import { AttendanceComponent }     from './attendance/attendance.component';
import { HelplineComponent }       from './helpline/helpline.component';
import { HiringComponent }         from './hiring/hiring.component';
import { HrLoansComponent }        from './loans/hr-loans.component';
import { RequisitionsComponent }   from './requisitions/requisitions.component';
import { ProjectHistoryComponent } from './project-history/project-history.component';

@NgModule({
  declarations: [],
  imports: [
    CommonModule,
    SharedModule,
    HrRoutingModule,
    EmployeesComponent,
    AttendanceComponent,
    HelplineComponent,
    HiringComponent,
    HrLoansComponent,
    RequisitionsComponent,
    ProjectHistoryComponent
  ]
})
export class HrModule { }
