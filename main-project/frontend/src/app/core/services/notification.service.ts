import { Injectable } from '@angular/core';
import { Subject, Observable } from 'rxjs';

export interface Notification {
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message: string;
  duration?: number;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private notifications$ = new Subject<Notification>();

  get stream(): Observable<Notification> { return this.notifications$.asObservable(); }

  success(title: string, message = ''): void { this.notifications$.next({ type: 'success', title, message, duration: 4000 }); }
  error(title: string, message = ''): void { this.notifications$.next({ type: 'error', title, message, duration: 6000 }); }
  warning(title: string, message = ''): void { this.notifications$.next({ type: 'warning', title, message, duration: 5000 }); }
  info(title: string, message = ''): void { this.notifications$.next({ type: 'info', title, message, duration: 4000 }); }
}
