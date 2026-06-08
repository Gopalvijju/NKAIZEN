import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SharedModule } from '@shared/shared.module';
import { FinanceRoutingModule } from './finance-routing.module';
import { FinanceReportsComponent } from './reports/reports.component';
import { FinanceCollectionsComponent } from './collections/collections.component';


@NgModule({
  declarations: [],
  imports: [
    CommonModule,
    SharedModule,
    FinanceRoutingModule,
    FinanceReportsComponent,
    FinanceCollectionsComponent
  ]
})
export class FinanceModule { }
