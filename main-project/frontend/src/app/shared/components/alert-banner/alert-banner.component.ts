import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'nk-alert-banner',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="alert-banner" [class]="type">
      <span class="alert-icon material-icons-outlined">{{iconMap[type]}}</span>
      <div class="alert-content">
        <strong *ngIf="title">{{title}}</strong>
        <span>{{message}}</span>
      </div>
    </div>
  `,
  styles: [`
    .alert-banner { display: flex; align-items: flex-start; gap: 10px; padding: 10px 14px; border-radius: 8px; margin-bottom: 8px; border: 1px solid; }
    .alert-banner.danger { background: #fff0f0; border-color: #e05252; }
    .alert-banner.warn { background: #fff4e0; border-color: #f5a623; }
    .alert-banner.info { background: #e6f1fb; border-color: #85b7eb; }
    .alert-banner.success { background: #f0fbf5; border-color: #4caf50; }
    .alert-icon { font-size: 18px; margin-top: 1px; }
    .alert-banner.danger .alert-icon { color: #c0392b; }
    .alert-banner.warn .alert-icon { color: #7a4500; }
    .alert-banner.info .alert-icon { color: #1e5fa8; }
    .alert-content { font-size: 12px; color: #4a4f6a; line-height: 1.5; }
    .alert-content strong { display: block; color: #1a1d2e; margin-bottom: 2px; }
  `]
})
export class AlertBannerComponent {
  @Input() type: 'danger' | 'warn' | 'info' | 'success' = 'info';
  @Input() title = '';
  @Input() message = '';

  iconMap: Record<string, string> = {
    danger: 'error', warn: 'warning', info: 'info', success: 'check_circle'
  };
}
