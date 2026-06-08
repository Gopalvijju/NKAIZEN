import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SharedModule } from '@shared/shared.module';
import { ReimbursementsRoutingModule } from './reimbursements-routing.module';
import { ClaimsComponent } from './claims/claims.component';
import { SubmitClaimComponent } from './submit/submit-claim.component';

@NgModule({
  declarations: [],
  imports: [
    CommonModule,
    SharedModule,
    ReimbursementsRoutingModule,
    ClaimsComponent,
    SubmitClaimComponent
  ]
})
export class ReimbursementsModule { }
