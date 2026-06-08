import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SharedModule } from '@shared/shared.module';
import { RecruitmentRoutingModule } from './recruitment-routing.module';

import { JobsComponent } from './jobs/jobs.component';
import { CandidatesComponent } from './candidates/candidates.component';

@NgModule({
  declarations: [],
  imports: [
    CommonModule,
    SharedModule,
    RecruitmentRoutingModule,
    JobsComponent,
    CandidatesComponent
  ]
})
export class RecruitmentModule {}
