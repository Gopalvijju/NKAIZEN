/* eslint-disable @typescript-eslint/no-explicit-any -- HTTP API response types; pending typed DTOs */
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class PayrollService {
  constructor(private api: ApiService) {}

  runPayroll(month: string, division?: string): Observable<any> {
    return this.api.post('/payroll/run', { month, division: division || 'Both' });
  }

  getSummary(month: string): Observable<any> { return this.api.get('/payroll/summary', { month }); }
  getRegister(params: any): Observable<any> { return this.api.get('/payroll/register', params); }
  getPayslip(employeeId: string, month: string): Observable<any> { return this.api.get(`/payroll/payslip/${employeeId}`, { month }); }
  getPayslipHistory(employeeId: string): Observable<any> { return this.api.get(`/payroll/payslips/${employeeId}`); }
  approvePayroll(month: string, division?: string): Observable<any> { return this.api.put('/payroll/approve', { month, division }); }
  generateBankFile(month: string, division?: string): Observable<any> { return this.api.post('/payroll/bank-file', { month, division }); }
  getAiFlags(month: string): Observable<any> { return this.api.get('/payroll/ai-flags', { month }); }
  getStatutorySummary(month: string): Observable<any> { return this.api.get('/payroll/statutory-summary', { month }); }

  // Loan Requests
  getLoans(params?: any): Observable<any> { return this.api.get('/payroll/loans', params); }
  getLoan(id: string): Observable<any> { return this.api.get(`/payroll/loans/${id}`); }
  requestLoan(data: any): Observable<any> { return this.api.post('/payroll/loans', data); }
  updateLoanStatus(id: string, status: string, remarks?: string): Observable<any> {
    return this.api.patch(`/payroll/loans/${id}/status`, { status, remarks });
  }

  disburse(payrollRunId: string): Observable<any> {
    return this.api.post('/payroll/disburse', { payrollRunId });
  }
}
