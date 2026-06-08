import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

import { SidebarComponent } from './components/sidebar/sidebar.component';
import { TopbarComponent } from './components/topbar/topbar.component';
import { KpiCardComponent } from './components/kpi-card/kpi-card.component';
import { DataTableComponent } from './components/data-table/data-table.component';
import { AlertBannerComponent } from './components/alert-banner/alert-banner.component';
import { PipelineComponent } from './components/pipeline/pipeline.component';
import { ChipComponent } from './components/chip/chip.component';
import { ProgressBarComponent } from './components/progress-bar/progress-bar.component';
import { FaceScanComponent } from './components/face-scan/face-scan.component';

@NgModule({
  declarations: [],
  imports: [
    CommonModule, RouterModule, FormsModule, ReactiveFormsModule,
    SidebarComponent, TopbarComponent, KpiCardComponent,
    DataTableComponent, AlertBannerComponent, PipelineComponent,
    ChipComponent, ProgressBarComponent, FaceScanComponent
  ],
  exports: [
    CommonModule, FormsModule, ReactiveFormsModule,
    SidebarComponent, TopbarComponent, KpiCardComponent,
    DataTableComponent, AlertBannerComponent, PipelineComponent,
    ChipComponent, ProgressBarComponent, FaceScanComponent
  ]
})
export class SharedModule {}
