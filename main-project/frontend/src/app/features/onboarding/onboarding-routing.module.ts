import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { OnboardingWizardComponent } from './onboarding-wizard.component';
import { Step1AccountComponent } from './steps/step1-account.component';
import { Step2CompanyComponent } from './steps/step2-company.component';
import { Step3SitesComponent } from './steps/step3-sites.component';
import { Step4BankComponent } from './steps/step4-bank.component';
import { Step5PlanComponent } from './steps/step5-plan.component';

const routes: Routes = [
  {
    path: '', component: OnboardingWizardComponent,
    children: [
      { path: '', redirectTo: 'account', pathMatch: 'full' },
      { path: 'account', component: Step1AccountComponent },
      { path: 'company', component: Step2CompanyComponent },
      { path: 'sites', component: Step3SitesComponent },
      { path: 'bank', component: Step4BankComponent },
      { path: 'plan', component: Step5PlanComponent }
    ]
  }
];

@NgModule({ imports: [RouterModule.forChild(routes)], exports: [RouterModule] })
export class OnboardingRoutingModule {}
