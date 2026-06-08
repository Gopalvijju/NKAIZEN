import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

export interface ExecutiveDashboard {
  workforce: { total: number; byDivision: Record<string, number> };
  attendance: { present: number; absent: number; rate: number };
  sites: { active: number };
  pipeline: { activeDeals: number; mtdWonValue: number; mtdWonCount: number };
  finance: { mtdInvoiced: number; outstanding: number };
  alerts: { overdueFilings: number; expiringContracts: number };
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
  constructor(private api: ApiService) {}

  getExecutiveDashboard(): Observable<ExecutiveDashboard> {
    return this.api.get<ExecutiveDashboard>('/dashboard/executive');
  }
}
