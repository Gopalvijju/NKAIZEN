import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'nk-kpi-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="kpi-card" [class]="variant">
      <div class="kpi-label">{{label}}</div>
      <div class="kpi-value">{{value}}</div>
      <div class="kpi-delta" [class.up]="deltaUp" [class.down]="!deltaUp" *ngIf="delta">
        {{deltaUp ? '↑' : '↓'}} {{delta}}
      </div>
      <div class="kpi-bar" *ngIf="progress !== undefined">
        <div class="kpi-bar-fill" [style.width.%]="progress"></div>
      </div>
      <span class="kpi-icon">{{icon}}</span>
    </div>
  `,
  styles: [`
    .kpi-card {
      background: #fff; border: 1px solid #e2e6f0; border-radius: 12px;
      padding: 16px 18px; position: relative; overflow: hidden;
      box-shadow: 0 2px 8px rgba(45,37,128,0.05);
    }
    .kpi-label { font-size: 11px; font-weight: 500; color: #8a90a8; text-transform: uppercase; letter-spacing: 0.05em; }
    .kpi-value { font-size: 26px; font-weight: 700; color: #1a1d2e; margin: 4px 0; }
    .kpi-delta { font-size: 12px; font-weight: 500; }
    .kpi-delta.up { color: #1a7a45; }
    .kpi-delta.down { color: #c0392b; }
    .kpi-bar { height: 3px; border-radius: 2px; margin-top: 10px; background: #e2e6f0; }
    .kpi-bar-fill { height: 100%; border-radius: 2px; background: linear-gradient(90deg, #2D2580, #0F6E56); }
    .kpi-icon { position: absolute; right: 16px; top: 50%; transform: translateY(-50%); font-size: 32px; opacity: 0.1; }
    .kpi-card.danger { border-color: #e05252; }
    .kpi-card.warn { border-color: #f5a623; }
    .kpi-card.success { border-color: #4caf50; }
  `]
})
export class KpiCardComponent {
  @Input() label = '';
  @Input() value: string | number = '';
  @Input() delta = '';
  @Input() deltaUp = true;
  @Input() icon = '';
  @Input() progress?: number;
  @Input() variant = '';
}
