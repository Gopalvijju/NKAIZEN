import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment';
import { Observable } from 'rxjs';

export interface AttritionRisk {
  employeeId: string;
  empCode: string;
  name: string;
  designation: string;
  riskScore: number;
  level: 'Critical' | 'High' | 'Medium' | 'Low';
  factors: string[];
}

@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  constructor(private http: HttpClient) {}

  getAttritionRisk(): Observable<{ data: AttritionRisk[] }> {
    return this.http.get<{ data: AttritionRisk[] }>(`${environment.apiUrl}/analytics/attrition-risk`);
  }
}
