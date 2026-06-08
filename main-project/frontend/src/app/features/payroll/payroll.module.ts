import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SharedModule } from '@shared/shared.module';
import { PayrollEngineComponent } from './engine/engine.component';
import { PayrollRunComponent } from './run/run.component';
import { LoanRequestComponent } from './loans/loans.component';
import { PayslipComponent } from './payslip/payslip.component';

const routes: Routes = [
  { path: '', redirectTo: 'engine', pathMatch: 'full' },
  { path: 'engine', component: PayrollEngineComponent },
  { path: 'run', component: PayrollRunComponent },
  { path: 'loans', component: LoanRequestComponent },
  { path: 'payslip', component: PayslipComponent }
];

@NgModule({
  declarations: [],
  imports: [
    SharedModule,
    RouterModule.forChild(routes),
    PayrollEngineComponent,
    PayrollRunComponent,
    LoanRequestComponent,
    PayslipComponent
  ]
})
export class PayrollModule {}
