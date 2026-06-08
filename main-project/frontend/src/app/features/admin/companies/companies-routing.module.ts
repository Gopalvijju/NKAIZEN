import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CompanyListComponent } from './company-list.component';
import { CompanyProfileComponent } from './company-profile.component';

const routes: Routes = [
  { path: '', component: CompanyListComponent },
  { path: ':orgId', component: CompanyProfileComponent }
];

@NgModule({ imports: [RouterModule.forChild(routes)], exports: [RouterModule] })
export class CompaniesRoutingModule {}
