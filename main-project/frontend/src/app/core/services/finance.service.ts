/* eslint-disable @typescript-eslint/no-explicit-any -- HTTP API response types; pending typed DTOs */
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class FinanceService {
  constructor(private api: ApiService) {}

  getInvoices(params?: any): Observable<any> { return this.api.get('/finance/invoices', params); }
  createInvoice(data: any): Observable<any> { return this.api.post('/finance/invoices', data); }
  recordPayment(invoiceId: string, data: any): Observable<any> { return this.api.put(`/finance/invoices/${invoiceId}/payment`, data); }
  getDashboard(): Observable<any> { return this.api.get('/finance/dashboard'); }
  getAging(): Observable<any> { return this.api.get('/finance/aging'); }
}
