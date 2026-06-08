import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ComplianceDashboardComponent } from './dashboard/compliance-dashboard.component';
import { ClientCompliancePortalComponent } from './client-portal/client-portal.component';

const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: ComplianceDashboardComponent },
  { path: 'portal', component: ClientCompliancePortalComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class ComplianceRoutingModule { }
