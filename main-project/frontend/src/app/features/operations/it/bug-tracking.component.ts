/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { SharedModule } from '@shared/shared.module';
import { OperationsService } from '@core/services/operations.service';

@Component({
  selector: 'nk-bug-tracking',
  standalone: true,
  imports: [SharedModule],
  template: `
    <div class="p-6">
      <div class="flex justify-between items-center mb-6">
        <h1 class="text-2xl font-bold">Bug Tracking & Issues</h1>
        <button class="bg-red-600 text-white px-4 py-2 rounded">Report Issue</button>
      </div>

      <div class="bg-white p-4 rounded shadow mb-6">
        <div class="flex gap-4 mb-4">
          <select (change)="filterIssues()" class="border p-2 rounded">
            <option value="">All Projects</option>
            <option *ngFor="let p of projects" [value]="p._id">{{p.name}}</option>
          </select>
          <select (change)="filterIssues()" class="border p-2 rounded">
            <option value="">All Statuses</option>
            <option value="todo">To Do</option>
            <option value="in_progress">In Progress</option>
            <option value="testing">Testing</option>
            <option value="done">Done</option>
          </select>
        </div>

        <table class="w-full text-left">
          <thead>
            <tr class="text-gray-500 border-b">
              <th class="pb-2">ID</th>
              <th class="pb-2">Title</th>
              <th class="pb-2">Type</th>
              <th class="pb-2">Priority</th>
              <th class="pb-2">Assignee</th>
              <th class="pb-2">Status</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let issue of issues" class="border-b hover:bg-gray-50">
              <td class="py-3 text-sm font-mono">{{issue._id.substring(18)}}</td>
              <td class="py-3">
                <div class="font-medium">{{issue.title}}</div>
                <div class="text-xs text-gray-400">{{issue.projectId?.name}}</div>
              </td>
              <td class="py-3">
                <span [class]="'capitalize ' + (issue.type === 'bug' ? 'text-red-600' : 'text-blue-600')">{{issue.type}}</span>
              </td>
              <td class="py-3">
                <span [class]="'px-2 py-1 rounded text-xs ' + getPriorityClass(issue.priority)">
                  {{issue.priority}}
                </span>
              </td>
              <td class="py-3">{{issue.assigneeId?.name || 'Unassigned'}}</td>
              <td class="py-3">
                <span class="px-2 py-1 bg-gray-100 rounded text-xs capitalize">{{issue.status.replace('_', ' ')}}</span>
              </td>
            </tr>
          </tbody>
        </table>
        <div *ngIf="issues.length === 0" class="py-10 text-center text-gray-500">
          No issues found matching filters.
        </div>
      </div>
    </div>
  `
})
export class BugTrackingComponent implements OnInit {
  issues: any[] = [];
  projects: any[] = [];

  constructor(private ops: OperationsService) {}

  ngOnInit() {
    this.ops.getItProjects().subscribe(res => this.projects = res.projects);
    this.loadIssues();
  }

  loadIssues() {
    this.ops.getIssues().subscribe(res => this.issues = res.issues);
  }

  filterIssues() {
    // Implement filter logic
  }

  getPriorityClass(p: string) {
    switch (p) {
      case 'critical': return 'bg-red-100 text-red-800 font-bold';
      case 'high': return 'bg-orange-100 text-orange-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-blue-100 text-blue-800';
    }
  }
}
