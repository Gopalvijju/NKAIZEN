import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { OperationsRoutingModule } from './operations-routing.module';
import { InventoryComponent } from './it/inventory.component';
import { SprintPlanningComponent } from './it/sprint-planning.component';
import { BugTrackingComponent } from './it/bug-tracking.component';
import { SitesComponent } from './sites/sites.component';
import { NonItOperationsComponent } from './non-it/non-it.component';
import { SSLGHubComponent } from './sslg-hub/sslg-hub.component';
import { RosterComponent } from './roster/roster.component';
import { WarRoomComponent } from './war-room/war-room.component';
import { IncidentListComponent } from './non-it-ops/incident-list.component';
import { AssetListComponent } from './non-it-ops/asset-list.component';
import { FleetListComponent } from './non-it-ops/fleet-list.component';
import { ProjectListComponent } from './non-it-ops/project-list.component';
import { SharedModule } from '@shared/shared.module';

@NgModule({
  declarations: [],
  imports: [
    CommonModule,
    OperationsRoutingModule,
    SharedModule,
    InventoryComponent,
    SprintPlanningComponent, 
    BugTrackingComponent, 
    SitesComponent, 
    NonItOperationsComponent, 
    SSLGHubComponent, 
    RosterComponent, 
    WarRoomComponent,
    IncidentListComponent,
    AssetListComponent,
    FleetListComponent,
    ProjectListComponent
  ]
})
export class OperationsModule { }
