import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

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

import { RoleGuard } from '@core/guards/role.guard';

const routes: Routes = [
  { 
    path: 'it/inventory', 
    component: InventoryComponent, 
    canActivate: [RoleGuard], 
    data: { roles: ['admin', 'manager', 'super_admin', 'master'], division: 'IT' } 
  },
  { 
    path: 'it/sprint-planning', 
    component: SprintPlanningComponent, 
    canActivate: [RoleGuard], 
    data: { roles: ['admin', 'manager', 'super_admin', 'master'], division: 'IT' } 
  },
  { 
    path: 'it/bug-tracking', 
    component: BugTrackingComponent, 
    canActivate: [RoleGuard], 
    data: { roles: ['admin', 'manager', 'super_admin', 'master'], division: 'IT' } 
  },
  { path: 'sites', component: SitesComponent },
  { path: 'non-it', component: NonItOperationsComponent },
  { path: 'sslg', component: SSLGHubComponent },
  { path: 'roster', component: RosterComponent },
  { path: 'war-room', component: WarRoomComponent },
  { path: 'incidents', component: IncidentListComponent },
  { path: 'assets', component: AssetListComponent },
  { path: 'fleet', component: FleetListComponent },
  { path: 'projects', component: ProjectListComponent },
  { path: '', redirectTo: 'sites', pathMatch: 'full' }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class OperationsRoutingModule { }
