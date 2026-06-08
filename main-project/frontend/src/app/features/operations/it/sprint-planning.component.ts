/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { SharedModule } from '@shared/shared.module';
import { OperationsService } from '@core/services/operations.service';

@Component({
  selector: 'nk-sprint-planning',
  standalone: true,
  imports: [SharedModule],
  template: `
    <!-- eslint-disable @angular-eslint/template/label-has-associated-control, @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <div class="p-6">
      <div class="flex justify-between items-center mb-6">
        <h1 class="text-2xl font-bold">Sprint Planning</h1>
        <button (click)="showNewSprintForm = true" class="bg-blue-600 text-white px-4 py-2 rounded">New Sprint</button>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div class="bg-white p-4 rounded shadow">          <h2 class="font-bold mb-4">Projects</h2>
          <div *ngFor="let p of projects" (click)="selectProject(p)" 
               [class.bg-blue-50]="selectedProject?._id === p._id"
               class="p-3 border-b cursor-pointer hover:bg-gray-50">
            <div class="font-medium">{{p.name}}</div>
            <div class="text-xs text-gray-500">{{p.code}}</div>
          </div>
        </div>

        <div class="md:col-span-2 bg-white p-4 rounded shadow">
          <h2 class="font-bold mb-4">Sprints for {{selectedProject?.name || '...'}}</h2>
          <table class="w-full text-left">
            <thead>
              <tr class="text-gray-500 border-b">
                <th class="pb-2">Sprint Name</th>
                <th class="pb-2">Goal</th>
                <th class="pb-2">Dates</th>
                <th class="pb-2">Status</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let s of sprints" class="border-b">
                <td class="py-3">{{s.name}}</td>
                <td class="py-3">{{s.goal}}</td>
                <td class="py-3">{{s.startDate | date:'shortDate'}} - {{s.endDate | date:'shortDate'}}</td>
                <td class="py-3">
                  <span [class]="'px-2 py-1 rounded text-xs ' + (s.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100')">
                    {{s.status}}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `
})
export class SprintPlanningComponent implements OnInit {
  projects: any[] = [];
  selectedProject: any = null;
  sprints: any[] = [];
  showNewSprintForm = false;

  constructor(private ops: OperationsService) {}

  ngOnInit() {
    this.ops.getItProjects().subscribe(res => {
      this.projects = res.projects;
      if (this.projects.length) this.selectProject(this.projects[0]);
    });
  }

  selectProject(p: any) {
    this.selectedProject = p;
    this.ops.getSprints(p._id).subscribe(res => {
      this.sprints = res.sprints;
    });
  }
}
