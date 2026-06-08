import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SharedModule } from '@shared/shared.module';
import { SalesPipelineComponent } from './pipeline/pipeline.component';
import { AccountsComponent } from './accounts/accounts.component';
import { ContractsComponent } from './contracts/contracts.component';
import { ClientsDashboardComponent } from './clients-dashboard/clients-dashboard.component';
import { SiteSurveyComponent } from './site-survey/site-survey.component';
import { LeadsComponent } from './leads/leads.component';

const routes: Routes = [
  { path: '', redirectTo: 'pipeline', pathMatch: 'full' },
  { path: 'pipeline', component: SalesPipelineComponent },
  { path: 'leads', component: LeadsComponent },
  { path: 'accounts', component: AccountsComponent },
  { path: 'dashboard', component: ClientsDashboardComponent },
  { path: 'contracts', component: ContractsComponent },
  { path: 'surveys/:leadId', component: SiteSurveyComponent }
];

@NgModule({
  declarations: [],
  imports: [
    SharedModule,
    RouterModule.forChild(routes),
    SalesPipelineComponent,
    LeadsComponent,
    AccountsComponent,
    ContractsComponent,
    ClientsDashboardComponent,
    SiteSurveyComponent
  ]
})
export class CrmModule {}
