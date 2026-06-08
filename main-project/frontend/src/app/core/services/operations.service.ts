/* eslint-disable @typescript-eslint/no-explicit-any -- HTTP API response types; pending typed DTOs */
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class OperationsService {
  constructor(private api: ApiService) {}

  getSites(params?: any): Observable<any> { return this.api.get('/operations/sites', params); }
  getSite(id: string): Observable<any> { return this.api.get(`/operations/sites/${id}`); }
  createSite(data: any): Observable<any> { return this.api.post('/operations/sites', data); }
  updateSite(id: string, data: any): Observable<any> { return this.api.put(`/operations/sites/${id}`, data); }
  getDeployment(): Observable<any> { return this.api.get('/operations/deployment'); }
  
  // Inventory
  getInventory(params?: any): Observable<any> { return this.api.get('/it-operations/inventory', params); }
  addInventoryItem(data: any): Observable<any> { return this.api.post('/it-operations/inventory', data); }
  updateInventoryItem(id: string, data: any): Observable<any> { return this.api.put(`/it-operations/inventory/${id}`, data); }

  getItProjects(): Observable<any> { return this.api.get('/it-operations/projects'); }
  createItProject(data: any): Observable<any> { return this.api.post('/it-operations/projects', data); }
  getSprints(projectId: string): Observable<any> { return this.api.get(`/it-operations/projects/${projectId}/sprints`); }
  createSprint(data: any): Observable<any> { return this.api.post('/it-operations/sprints', data); }
  getIssues(params?: any): Observable<any> { return this.api.get('/it-operations/issues', params); }
  createIssue(data: any): Observable<any> { return this.api.post('/it-operations/issues', data); }
  updateIssue(id: string, data: any): Observable<any> { return this.api.put(`/it-operations/issues/${id}`, data); }

  getWorkOrders(): Observable<any> { return this.api.get('/operations/work-orders'); }
  createIncident(data: any): Observable<any> { return this.api.post('/operations/incidents', data); }

  // Non-IT Operations
  getMaintenance(): Observable<any> { return this.api.get('/operations/maintenance'); }
  createMaintenance(data: any): Observable<any> { return this.api.post('/operations/maintenance', data); }
  getFleet(): Observable<any> { return this.api.get('/operations/fleet'); }
  createFleet(data: any): Observable<any> { return this.api.post('/operations/fleet', data); }

  // Roster
  getRoster(siteId: string, startDate: string, endDate: string): Observable<any> {
    return this.api.get('/roster', { siteId, startDate, endDate });
  }
  updateRosterBulk(siteId: string, schedules: any[]): Observable<any> {
    return this.api.post('/roster/bulk', { siteId, schedules });
  }
  getRosterGaps(siteId: string, date: string): Observable<any> {
    return this.api.get('/roster/gaps', { siteId, date });
  }

  // Attendance
  checkIn(data: any): Observable<any> { return this.api.post('/attendance/check-in', data); }
  checkOut(data: any): Observable<any> { return this.api.post('/attendance/check-out', data); }
  getDailyAttendance(date?: string, siteId?: string): Observable<any> { return this.api.get('/attendance/daily', { date, siteId }); }
  getMonthlyAttendance(employeeId: string, month: string): Observable<any> { return this.api.get(`/attendance/monthly/${employeeId}`, { month }); }
  bulkMarkAttendance(records: any[]): Observable<any> { return this.api.post('/attendance/bulk-mark', { records }); }
}
