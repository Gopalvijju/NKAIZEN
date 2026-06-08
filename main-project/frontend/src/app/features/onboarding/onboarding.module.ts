import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { OnboardingRoutingModule } from './onboarding-routing.module';
import { OnboardingWizardComponent } from './onboarding-wizard.component';
import { Step1AccountComponent } from './steps/step1-account.component';
import { Step2CompanyComponent } from './steps/step2-company.component';
import { Step3SitesComponent } from './steps/step3-sites.component';
import { Step4BankComponent } from './steps/step4-bank.component';
import { Step5PlanComponent } from './steps/step5-plan.component';

@NgModule({
  declarations: [],
  imports: [CommonModule, ReactiveFormsModule, OnboardingRoutingModule, OnboardingWizardComponent, Step1AccountComponent, Step2CompanyComponent, Step3SitesComponent, Step4BankComponent, Step5PlanComponent]
})
export class OnboardingModule {}
