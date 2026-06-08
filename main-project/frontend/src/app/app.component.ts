/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { AuthService } from './core/services/auth.service';
import { BrandingService } from './core/services/branding.service';
import { NotificationService, Notification } from './core/services/notification.service';
import { filter } from 'rxjs/operators';
import { Subscription } from 'rxjs';

@Component({
  selector: 'nk-root',
  standalone: false,
  template: `
    <div class="app-shell" [class.authenticated]="isAuthenticated" [class.mobile]="isMobile">
      <nk-sidebar *ngIf="isAuthenticated && !isLoginPage" [collapsed]="sidebarCollapsed"></nk-sidebar>
      <div class="main-area" [class.sidebar-open]="isAuthenticated && !sidebarCollapsed && !isLoginPage">
        <nk-topbar *ngIf="isAuthenticated && !isLoginPage" (toggleSidebar)="sidebarCollapsed = !sidebarCollapsed"></nk-topbar>
        <main class="page-content" [class.full-width]="isLoginPage">
          <router-outlet></router-outlet>
        </main>
      </div>
    </div>

    <!-- Global Toast Notifications -->
    <div class="toast-stack">
      <div *ngFor="let t of toasts" class="toast" [class]="'toast-' + t.type">
        <div class="toast-icon">
          <span *ngIf="t.type==='success'">✅</span>
          <span *ngIf="t.type==='error'">❌</span>
          <span *ngIf="t.type==='warning'">⚠️</span>
          <span *ngIf="t.type==='info'">ℹ️</span>
        </div>
        <div class="toast-body">
          <div class="toast-title">{{t.title}}</div>
          <div class="toast-msg" *ngIf="t.message">{{t.message}}</div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .app-shell {
      display: flex;
      min-height: 100vh;
      background: var(--bg-primary);
    }
    .main-area {
      flex: 1;
      display: flex;
      flex-direction: column;
      transition: margin-left 0.3s ease;
    }
    .main-area.sidebar-open {
      margin-left: 260px;
    }
    .page-content {
      flex: 1;
      padding: 0;
      overflow-y: auto;
    }
    .page-content.full-width {
      margin-left: 0;
    }
    @media (max-width: 768px) {
      .main-area.sidebar-open { margin-left: 0; }
    }

    /* ── Toast Notifications ── */
    .toast-stack { position: fixed; bottom: 24px; right: 24px; z-index: 9999; display: flex; flex-direction: column; gap: 10px; pointer-events: none; }
    .toast { display: flex; align-items: flex-start; gap: 12px; padding: 14px 18px; border-radius: 12px; min-width: 280px; max-width: 380px; box-shadow: 0 8px 24px rgba(0,0,0,0.15); animation: slideUp 0.25s ease-out; pointer-events: all; }
    @keyframes slideUp { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
    .toast-success { background: #ecfdf5; border: 1px solid #6ee7b7; }
    .toast-error   { background: #fef2f2; border: 1px solid #fca5a5; }
    .toast-warning { background: #fffbeb; border: 1px solid #fcd34d; }
    .toast-info    { background: #eff6ff; border: 1px solid #93c5fd; }
    .toast-icon { font-size: 18px; line-height: 1.4; }
    .toast-body { flex: 1; }
    .toast-title { font-size: 13px; font-weight: 700; color: #111827; }
    .toast-msg   { font-size: 12px; color: #6b7280; margin-top: 2px; }
  `]
})
export class AppComponent implements OnInit, OnDestroy {
  isAuthenticated = false;
  isLoginPage = false;
  sidebarCollapsed = false;
  isMobile = false;
  toasts: Notification[] = [];
  private toastSub!: Subscription;

  constructor(
    private authService: AuthService,
    private brandingService: BrandingService,
    private router: Router,
    private notifyService: NotificationService
  ) {}

  ngOnInit() {
    // Subscribe to notifications — render global toasts
    this.toastSub = this.notifyService.stream.subscribe(n => {
      this.toasts.push(n);
      setTimeout(() => {
        this.toasts = this.toasts.filter(t => t !== n);
      }, n.duration || 4000);
    });
    this.authService.currentUser$.subscribe(user => {
      this.isAuthenticated = !!user;
      if (user?.orgId) {
        this.brandingService.loadBranding(user.orgId).subscribe();
      } else {
        this.brandingService.resetBranding();
      }
    });

    this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe((e: any) => {
      const url = e.urlAfterRedirects || '';
      this.isLoginPage = url.includes('/login') || url.includes('/welcome');
    });

    this.isMobile = window.innerWidth < 768;
    window.addEventListener('resize', () => {
      this.isMobile = window.innerWidth < 768;
      if (this.isMobile) this.sidebarCollapsed = true;
    });
  }

  ngOnDestroy() { this.toastSub?.unsubscribe(); }
}
