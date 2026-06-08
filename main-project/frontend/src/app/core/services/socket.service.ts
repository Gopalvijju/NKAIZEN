/* eslint-disable @typescript-eslint/no-explicit-any -- HTTP API response types; pending typed DTOs */
import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { io, Socket } from 'socket.io-client';
import { environment } from '@env/environment';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class SocketService {
  private socket: Socket | null = null;
  private alerts$ = new Subject<any>();

  constructor(private authService: AuthService) {}

  connect(): void {
    if (this.socket?.connected) return;
    this.socket = io(environment.wsUrl, { auth: { token: this.authService.token } });

    this.socket.on('connect', () => {
      const user = this.authService.currentUser;
      if (user) this.socket!.emit('join_org', user.orgId);
    });

    this.socket.on('alert', (data: any) => this.alerts$.next(data));
    this.socket.on('payroll_update', (data: any) => this.alerts$.next({ type: 'payroll', ...data }));
    this.socket.on('sla_breach', (data: any) => this.alerts$.next({ type: 'sla_breach', ...data }));
  }

  disconnect(): void {
    this.socket?.disconnect();
    this.socket = null;
  }

  onAlerts(): Observable<any> { return this.alerts$.asObservable(); }

  emit(event: string, data: any): void { this.socket?.emit(event, data); }
}
