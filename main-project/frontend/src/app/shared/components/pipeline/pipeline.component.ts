import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface PipelineStage { label: string; count: number; value?: number; active?: boolean; }

@Component({
  selector: 'nk-pipeline',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="pipeline-container">
      <div class="pipeline">
        <div class="pipe-stage" *ngFor="let stage of stages; let last = last" [class.active-stage]="stage.active">
          <div class="pipe-label">{{stage.label}}</div>
          <div class="pipe-count">{{stage.count}}</div>
          <div class="pipe-value" *ngIf="stage.value">₹{{stage.value}}L</div>
          <div class="pipe-arrow" *ngIf="!last">▶</div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .pipeline-container { overflow-x: auto; padding-bottom: 4px; }
    .pipeline { display: flex; gap: 0; min-width: 700px; }
    .pipe-stage { 
      flex: 1; min-width: 120px; background: var(--surface2); border: 1px solid var(--border); 
      padding: 12px 10px; text-align: center; position: relative; 
      transition: 0.2s;
    }
    .pipe-stage:first-child { border-radius: 8px 0 0 8px; }
    .pipe-stage:last-child { border-radius: 0 8px 8px 0; }
    
    .pipe-stage.active-stage { 
      background: linear-gradient(135deg, rgba(83,74,183,.08), rgba(15,110,86,.08)); 
      border-color: var(--brand-mid);
      .pipe-count { color: var(--brand-primary); }
    }
    
    .pipe-label { font-size: 10px; font-weight: 700; color: var(--text2); text-transform: uppercase; letter-spacing: .05em; }
    .pipe-count { font-size: 22px; font-weight: 800; color: var(--text3); margin: 4px 0 2px; }
    .pipe-value { font-size: 11px; color: var(--text3); font-weight: 600; }
    
    .pipe-arrow {
      position: absolute; right: -10px; top: 50%; transform: translateY(-50%);
      font-size: 12px; color: var(--text3); z-index: 10;
      background: var(--surface2); padding: 2px; border-radius: 50%;
    }
    .pipe-stage.active-stage .pipe-arrow { color: var(--brand-mid); background: #fff; }
  `]
})
export class PipelineComponent {
  @Input() stages: PipelineStage[] = [
    { label: 'Prospect', count: 18, value: 24 },
    { label: 'Proposal', count: 9, value: 52 },
    { label: 'Negotiate', count: 5, value: 38 },
    { label: 'Contract', count: 3, value: 44 },
    { label: 'Won MTD', count: 7, value: 42 }
  ];

  @Input() set activeStage(index: number) {
    this.stages.forEach((s, i) => s.active = i === index);
  }
}
