import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'nk-progress-bar',
  standalone: true,
  imports: [CommonModule],
  template: `<div class="progress"><div class="fill" [style.width.%]="value" [style.background]="color"></div></div>`,
  styles: [`
    .progress { height: 6px; background: #e2e6f0; border-radius: 4px; overflow: hidden; }
    .fill { height: 100%; border-radius: 4px; transition: width 0.4s ease; }
  `]
})
export class ProgressBarComponent {
  @Input() value = 0;
  @Input() color = 'linear-gradient(90deg, #2D2580, #0F6E56)';
}
