/* eslint-disable @typescript-eslint/no-explicit-any -- HTTP API response types; pending typed DTOs */
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class CrmService {
  constructor(private api: ApiService) {}

  // Leads
  getLeads(params?: any): Observable<any> { return this.api.get('/crm/leads', params); }
  getPipeline(division?: string): Observable<any> { return this.api.get('/crm/leads/pipeline', { division }); }
  createLead(data: any): Observable<any> { return this.api.post('/crm/leads', data); }
  updateLead(id: string, data: any): Observable<any> { return this.api.put(`/crm/leads/${id}`, data); }
  updateLeadStage(id: string, stage: string): Observable<any> { return this.api.put(`/crm/leads/${id}/stage`, { stage }); }
  addActivity(leadId: string, activity: any): Observable<any> { return this.api.post(`/crm/leads/${leadId}/activities`, activity); }
  deleteLead(id: string): Observable<any> { return this.api.delete(`/crm/leads/${id}`); }

  // Accounts
  getAccounts(params?: any): Observable<any> { return this.api.get('/crm/accounts', params); }
  getAccount(id: string): Observable<any> { return this.api.get(`/crm/accounts/${id}`); }
  createAccount(data: any): Observable<any> { return this.api.post('/crm/accounts', data); }
  updateAccount(id: string, data: any): Observable<any> { return this.api.put(`/crm/accounts/${id}`, data); }

  // Contracts
  getContracts(params?: any): Observable<any> { return this.api.get('/crm/contracts', params); }
  createContract(data: any): Observable<any> { return this.api.post('/crm/contracts', data); }
  updateContract(id: string, data: any): Observable<any> { return this.api.put(`/crm/contracts/${id}`, data); }
  updateContractStatus(id: string, status: string): Observable<any> { return this.api.put(`/crm/contracts/${id}/status`, { status }); }

  // Licenses
  getLicenses(params?: any): Observable<any> { return this.api.get('/crm/licenses', params); }
  createLicense(data: any): Observable<any> { return this.api.post('/crm/licenses', data); }

  // Attendance
  getAttendance(params?: any): Observable<any> { return this.api.get('/crm/attendance', params); }
  saveAttendance(data: any): Observable<any> { return this.api.post('/crm/attendance', data); }

  // Billing
  getBills(params?: any): Observable<any> { return this.api.get('/crm/billing', params); }
  generateBill(data: any): Observable<any> { return this.api.post('/crm/billing/generate', data); }

  // Receipts
  getReceipts(params?: any): Observable<any> { return this.api.get('/crm/receipts', params); }
  createReceipt(data: any): Observable<any> { return this.api.post('/crm/receipts', data); }

  // Site Surveys
  getSurveys(): Observable<any> { return this.api.get('/crm/surveys'); }
  getSurveyByLead(leadId: string): Observable<any> { return this.api.get(`/crm/surveys/lead/${leadId}`); }
  saveSurvey(data: any): Observable<any> { 
    return data._id ? this.api.put(`/crm/surveys/${data._id}`, data) : this.api.post('/crm/surveys', data); 
  }
}
