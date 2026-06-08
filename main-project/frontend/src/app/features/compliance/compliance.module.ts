import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SharedModule } from '@shared/shared.module';
import { ComplianceRoutingModule } from './compliance-routing.module';
import { ComplianceDashboardComponent } from './dashboard/compliance-dashboard.component';
import { ClientCompliancePortalComponent } from './client-portal/client-portal.component';


@NgModule({
  declarations: [],
  imports: [
    CommonModule,
    SharedModule,
    ComplianceRoutingModule,
    ComplianceDashboardComponent,
    ClientCompliancePortalComponent
  ]
})
export class ComplianceModule { }
