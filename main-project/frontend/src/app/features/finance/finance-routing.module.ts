import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { FinanceReportsComponent } from './reports/reports.component';
import { FinanceCollectionsComponent } from './collections/collections.component';

const routes: Routes = [
  { path: '', redirectTo: 'collections', pathMatch: 'full' },
  { path: 'collections', component: FinanceCollectionsComponent },
  { path: 'reports', component: FinanceReportsComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class FinanceRoutingModule { }
