import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class AdminService {
  constructor(private api: ApiService) {}

  getCompanies(params?: { search?: string; status?: string; page?: number }): Observable<any> {
    return this.api.get('/admin/companies', params);
  }

  getCompany(orgId: string): Observable<any> {
    return this.api.get(`/admin/companies/${orgId}`);
  }

  updateCompany(orgId: string, data: any): Observable<any> {
    return this.api.patch(`/admin/companies/${orgId}`, data);
  }

  sendResumeLink(orgId: string): Observable<any> {
    return this.api.post(`/admin/companies/${orgId}/resume-link`, {});
  }
}
