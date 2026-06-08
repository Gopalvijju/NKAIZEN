/* eslint-disable @typescript-eslint/no-explicit-any -- HTTP API response types; pending typed DTOs */
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class VehicleService {
  constructor(private http: HttpClient) {}

  getVehicles(): Observable<{ vehicles: any[] }> {
    return this.http.get<{ vehicles: any[] }>(`${environment.apiUrl}/vehicles`);
  }

  getVehicleHistory(id: string): Observable<{ history: any[] }> {
    return this.http.get<{ history: any[] }>(`${environment.apiUrl}/vehicles/${id}/history`);
  }

  logTrip(id: string, trip: any): Observable<any> {
    return this.http.post(`${environment.apiUrl}/vehicles/${id}/trip`, trip);
  }

  logFuel(id: string, fuel: any): Observable<any> {
    return this.http.post(`${environment.apiUrl}/vehicles/${id}/fuel`, fuel);
  }
}
