import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CompaniesRoutingModule } from './companies-routing.module';
import { CompaniesComponent } from './companies.component';
import { CompanyListComponent } from './company-list.component';
import { CompanyProfileComponent } from './company-profile.component';

@NgModule({
  declarations: [],
  imports: [CommonModule, FormsModule, CompaniesRoutingModule, CompaniesComponent, CompanyListComponent, CompanyProfileComponent]
})
export class CompaniesModule {}
