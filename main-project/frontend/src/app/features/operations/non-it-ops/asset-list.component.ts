/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { SharedModule } from '@shared/shared.module';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment';

@Component({
  selector: 'nk-asset-list',
  standalone: true,
  imports: [SharedModule],
  template: `
    <div class="page-header animate-fade-in">
      <div>
        <h1 class="page-title">Asset Inventory</h1>
        <p class="page-subtitle">Track and manage physical equipment & tools</p>
      </div>
      <div class="header-actions">
        <button class="btn-secondary mr-2">Audit Inventory</button>
        <button class="btn-primary">Add Asset</button>
      </div>
    </div>

    <div class="card animate-fade-in">
      <div class="table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th>Asset Code</th>
              <th>Name</th>
              <th>Category</th>
              <th>Assigned To</th>
              <th>Condition</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let asset of assets">
              <td class="bold">{{asset.assetCode}}</td>
              <td>{{asset.name}}</td>
              <td>{{asset.category}}</td>
              <td>{{asset.assignedTo || 'Unassigned'}}</td>
              <td>
                <span class="condition-dot" [class]="asset.condition"></span>
                {{asset.condition | titlecase}}
              </td>
              <td>
                <span class="status-pill" [class]="asset.status">{{asset.status | uppercase}}</span>
              </td>
            </tr>
            <tr *ngIf="loading">
              <td colspan="6" class="empty-cell">Loading assets…</td>
            </tr>
            <tr *ngIf="!loading && error">
              <td colspan="6" class="empty-cell error-cell">{{error}} <button class="retry-btn" (click)="load()">Retry</button></td>
            </tr>
            <tr *ngIf="!loading && !error && assets.length === 0">
              <td colspan="6" class="empty-cell">No assets registered yet.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
  styles: [`
    .condition-dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 6px; }
    .condition-dot.good { background: #10b981; }
    .condition-dot.damaged { background: #ef4444; }
    .status-pill.available { background: #ecfdf5; color: #059669; }
    .status-pill.in_use { background: #eff6ff; color: #2563eb; }
    .mr-2 { margin-right: 12px; }
  `]
})
export class AssetListComponent implements OnInit {
  assets: any[] = [];
  loading = true;
  error = '';
  constructor(private http: HttpClient) {}
  ngOnInit() { this.load(); }
  load() {
    this.loading = true;
    this.error = '';
    this.http.get<any>(`${environment.apiUrl}/assets`).subscribe({
      next: (res) => { this.assets = res.assets || []; this.loading = false; },
      error: (err) => { this.error = err.error?.error || 'Failed to load assets.'; this.loading = false; }
    });
  }
}
