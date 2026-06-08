/* eslint-disable @typescript-eslint/no-explicit-any -- HTTP API response types; pending typed DTOs */
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class HrService {
  constructor(private api: ApiService) {}

  getEmployees(params?: any): Observable<any> { return this.api.get('/hr/employees', params); }
  getEmployeeStats(): Observable<any> { return this.api.get('/hr/employees/stats'); }
  getEmployee(id: string): Observable<any> { return this.api.get(`/hr/employees/${id}`); }
  createEmployee(data: any): Observable<any> { return this.api.post('/hr/employees', data); }
  updateEmployee(id: string, data: any): Observable<any> { return this.api.put(`/hr/employees/${id}`, data); }
  transferEmployee(id: string, data: any): Observable<any> { return this.api.put(`/hr/employees/${id}/transfer`, data); }
  exitEmployee(id: string, data: any): Observable<any> { return this.api.put(`/hr/employees/${id}/exit`, data); }
}
