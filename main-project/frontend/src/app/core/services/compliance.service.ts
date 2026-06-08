/* eslint-disable @typescript-eslint/no-explicit-any -- HTTP API response types; pending typed DTOs */
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class ComplianceService {
  constructor(private api: ApiService) {}

  getCalendar(month?: string): Observable<any> { return this.api.get('/compliance/calendar', { month }); }
  getAlerts(): Observable<any> { return this.api.get('/compliance/alerts'); }
  getDashboard(): Observable<any> { return this.api.get('/compliance/dashboard'); }
  createFiling(data: any): Observable<any> { return this.api.post('/compliance/filings', data); }
  markFiled(id: string, data: any): Observable<any> { return this.api.put(`/compliance/filings/${id}/filed`, data); }
}
