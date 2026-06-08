import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { ClaimsComponent } from './claims/claims.component';
import { SubmitClaimComponent } from './submit/submit-claim.component';

const routes: Routes = [
  { path: '', component: ClaimsComponent },
  { path: 'submit', component: SubmitClaimComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class ReimbursementsRoutingModule { }
