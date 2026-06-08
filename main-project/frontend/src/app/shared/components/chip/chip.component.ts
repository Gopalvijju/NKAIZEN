import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'nk-chip',
  standalone: true,
  imports: [CommonModule],
  template: `
<span class="chip" [class]="variant">{{label}}</span>`,
  styles: [`
    .chip { display: inline-block; font-size: 10px; font-weight: 500; padding: 2px 8px; border-radius: 10px; border: 1px solid; }
    .chip.it { background: #e6f1fb; color: #0c447c; border-color: #85b7eb; }
    .chip.nonit { background: #e1f5ee; color: #085041; border-color: #5dcaa5; }
    .chip.security { background: #faece7; color: #712b13; border-color: #f0997b; }
    .chip.warn { background: #fff4e0; color: #7a4500; border-color: #f5a623; }
    .chip.danger { background: #fff0f0; color: #8b1a1a; border-color: #e05252; }
    .chip.success { background: #f0fbf5; color: #1a5c35; border-color: #4caf50; }
    .chip.purple { background: #eeedfe; color: #3c3489; border-color: #afa9ec; }
  `]
})
export class ChipComponent {
  @Input() label = '';
  @Input() variant = '';
}
