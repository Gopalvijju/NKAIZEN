/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface TableColumn {
  key: string;
  label: string;
  type?: 'text' | 'chip' | 'status' | 'currency' | 'date' | 'progress';
  chipVariant?: string;
}

@Component({
  selector: 'nk-data-table',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="table-wrapper">
      <table class="nk-table">
        <thead>
          <tr>
            <th *ngFor="let col of columns" (click)="sort(col.key)">
              {{col.label}}
              <span class="sort-icon" *ngIf="sortKey === col.key">{{sortDir === 'asc' ? '↑' : '↓'}}</span>
            </th>
            <th *ngIf="actions">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let row of data; trackBy: trackByFn" (click)="rowClick.emit(row)">
            <td *ngFor="let col of columns">
              <ng-container [ngSwitch]="col.type">
                <span *ngSwitchCase="'chip'" class="chip" [class]="getChipClass(row[col.key])">{{row[col.key]}}</span>
                <span *ngSwitchCase="'currency'">₹{{row[col.key] | number}}</span>
                <span *ngSwitchCase="'date'">{{row[col.key] | date:'mediumDate'}}</span>
                <span *ngSwitchCase="'status'" class="status-dot" [class]="getStatusClass(row[col.key])"></span>
                <div *ngSwitchCase="'progress'" class="progress-cell">
                  <div class="progress-bar"><div class="progress-fill" [style.width.%]="row[col.key]"></div></div>
                  <small>{{row[col.key]}}%</small>
                </div>
                <span *ngSwitchDefault>{{row[col.key]}}</span>
              </ng-container>
            </td>
            <td *ngIf="actions">
              <button class="action-btn" *ngFor="let act of actions" (click)="actionClick.emit({action: act, row: row}); $event.stopPropagation()">
                <span class="material-icons-outlined">{{act.icon}}</span>
              </button>
            </td>
          </tr>
          <tr *ngIf="data.length === 0"><td [colSpan]="columns.length + (actions ? 1 : 0)" class="empty">No data found</td></tr>
        </tbody>
      </table>
    </div>

    <div class="pagination" *ngIf="totalPages > 1">
      <button (click)="pageChange.emit(currentPage - 1)" [disabled]="currentPage <= 1">Previous</button>
      <span>Page {{currentPage}} of {{totalPages}}</span>
      <button (click)="pageChange.emit(currentPage + 1)" [disabled]="currentPage >= totalPages">Next</button>
    </div>
  `,
  styles: [`
    .table-wrapper { overflow-x: auto; }
    .nk-table { width: 100%; border-collapse: collapse; font-size: 13px; }
    .nk-table th { background: #f7f8fc; padding: 10px 14px; text-align: left; font-weight: 600; color: #4a4f6a; font-size: 11px; border-bottom: 1px solid #e2e6f0; cursor: pointer; white-space: nowrap; }
    .nk-table td { padding: 10px 14px; border-bottom: 1px solid #e2e6f0; color: #1a1d2e; }
    .nk-table tr:hover td { background: #f7f8fc; cursor: pointer; }
    .chip { display: inline-block; font-size: 10px; font-weight: 500; padding: 2px 8px; border-radius: 10px; border: 1px solid; }
    .chip.it { background: #e6f1fb; color: #0c447c; border-color: #85b7eb; }
    .chip.nonit { background: #e1f5ee; color: #085041; border-color: #5dcaa5; }
    .chip.security { background: #faece7; color: #712b13; border-color: #f0997b; }
    .chip.warn { background: #fff4e0; color: #7a4500; border-color: #f5a623; }
    .chip.danger { background: #fff0f0; color: #8b1a1a; border-color: #e05252; }
    .chip.success { background: #f0fbf5; color: #1a5c35; border-color: #4caf50; }
    .status-dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }
    .status-dot.green { background: #22c55e; }
    .status-dot.orange { background: #f59e0b; }
    .status-dot.red { background: #ef4444; }
    .progress-cell { display: flex; align-items: center; gap: 6px; }
    .progress-bar { flex: 1; height: 5px; background: #e2e6f0; border-radius: 3px; overflow: hidden; }
    .progress-fill { height: 100%; background: linear-gradient(90deg, #2D2580, #0F6E56); border-radius: 3px; }
    .empty { text-align: center; color: #8a90a8; padding: 32px; }
    .action-btn { background: none; border: none; cursor: pointer; color: #8a90a8; padding: 4px; border-radius: 4px; }
    .action-btn:hover { background: #f0f2f8; color: #2D2580; }
    .pagination { display: flex; align-items: center; justify-content: center; gap: 12px; padding: 12px; font-size: 13px; }
    .pagination button { padding: 6px 12px; border: 1px solid #e2e6f0; border-radius: 6px; background: #fff; cursor: pointer; font-size: 12px; }
    .pagination button:disabled { opacity: 0.5; cursor: not-allowed; }
    .sort-icon { font-size: 10px; }
    @media (max-width: 768px) { .nk-table { font-size: 11px; } .nk-table th, .nk-table td { padding: 8px 10px; } }
  `]
})
export class DataTableComponent {
  @Input() columns: TableColumn[] = [];
  @Input() data: any[] = [];
  @Input() actions: { icon: string; action: string }[] | null = null;
  @Input() currentPage = 1;
  @Input() totalPages = 1;
  @Output() rowClick = new EventEmitter<any>();
  @Output() actionClick = new EventEmitter<any>();
  @Output() pageChange = new EventEmitter<number>();

  sortKey = '';
  sortDir: 'asc' | 'desc' = 'asc';

  sort(key: string): void {
    if (this.sortKey === key) this.sortDir = this.sortDir === 'asc' ? 'desc' : 'asc';
    else { this.sortKey = key; this.sortDir = 'asc'; }
    this.data.sort((a, b) => {
      const val = a[key] > b[key] ? 1 : -1;
      return this.sortDir === 'asc' ? val : -val;
    });
  }

  trackByFn(index: number): number { return index; }
  getChipClass(value: string): string { return (value || '').toLowerCase().replace(/\s/g, ''); }
  getStatusClass(value: string): string { return value || ''; }
}
