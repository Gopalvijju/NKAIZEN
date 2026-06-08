import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { Router } from '@angular/router';
import { environment } from '@env/environment';

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  sector: string;
  division: string;
  orgId: string;
  language: string;
  avatar?: string;
  employeeId?: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private currentUserSubject = new BehaviorSubject<User | null>(this.getStoredUser());
  currentUser$ = this.currentUserSubject.asObservable();

  constructor(private http: HttpClient, private router: Router) {}

  get currentUser(): User | null { return this.currentUserSubject.value; }
  get token(): string | null { return localStorage.getItem('nk_token'); }
  get isAuthenticated(): boolean { return !!this.token && !!this.currentUser; }

  login(identifier: string, password: string, orgId?: string): Observable<LoginResponse> {
    const trimmedId = identifier.trim().toLowerCase();
    const trimmedPass = password.trim();

    return this.http.post<LoginResponse>(`${environment.apiUrl}/auth/login`, { 
      email: trimmedId, 
      password: trimmedPass, 
      orgId 
    }).pipe(
      tap(res => this.setSession(res))
    );
  }

  private setSession(res: LoginResponse): void {
    localStorage.setItem('nk_token', res.accessToken);
    localStorage.setItem('nk_refresh', res.refreshToken);
    localStorage.setItem('nk_user', JSON.stringify(res.user));
    this.currentUserSubject.next(res.user);
  }

  logout(): void {
    const refreshToken = localStorage.getItem('nk_refresh');
    this.http.post(`${environment.apiUrl}/auth/logout`, { refreshToken }).subscribe();
    localStorage.removeItem('nk_token');
    localStorage.removeItem('nk_refresh');
    localStorage.removeItem('nk_user');
    this.currentUserSubject.next(null);
    this.router.navigate(['/login']);
  }

  refreshToken(): Observable<{ accessToken: string }> {
    const refreshToken = localStorage.getItem('nk_refresh');
    return this.http.post<{ accessToken: string }>(`${environment.apiUrl}/auth/refresh`, { refreshToken }).pipe(
      tap(res => localStorage.setItem('nk_token', res.accessToken))
    );
  }

  private getStoredUser(): User | null {
    const stored = localStorage.getItem('nk_user');
    return stored ? JSON.parse(stored) : null;
  }

  hasRole(...roles: string[]): boolean {
    if (!this.currentUser) return false;
    const superRoles = ['super_admin', 'master', 'admin'];
    return roles.includes(this.currentUser.role) || superRoles.includes(this.currentUser.role);
  }

  hasDivision(division: string): boolean {
    return this.currentUser ? this.currentUser.division === division || this.currentUser.division === 'Both' : false;
  }
}
