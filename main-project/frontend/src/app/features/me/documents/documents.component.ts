/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { SharedModule } from '@shared/shared.module';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment';

@Component({
  selector: 'nk-me-documents',
  standalone: true,
  imports: [SharedModule, RouterModule],
  template: `
    <div class="me-container animate-fade-in">
      <div class="page-header">
        <div>
          <a routerLink="/me" class="back-link">
            <span class="material-icons-outlined">arrow_back</span> My Portal
          </a>
          <h1 class="page-title">My Documents</h1>
          <p class="page-subtitle">Your employment documents and records</p>
        </div>
      </div>

      <div *ngIf="loading" class="loading-state">
        <div class="spinner"></div><p>Loading documents...</p>
      </div>

      <div *ngIf="!loading">
        <div *ngIf="documents.length === 0" class="empty-card">
          <span class="material-icons-outlined empty-icon">folder_open</span>
          <p>No documents available.</p>
        </div>
        <div *ngIf="documents.length > 0" class="doc-list">
          <div *ngFor="let doc of documents" class="doc-card">
            <div class="doc-icon-wrap">
              <span class="material-icons-outlined doc-icon">{{ getDocIcon(doc.type) }}</span>
            </div>
            <div class="doc-info">
              <div class="doc-name">{{ doc.name }}</div>
              <div class="doc-meta">
                <span class="doc-type-badge">{{ doc.type }}</span>
                <span class="doc-date">Uploaded {{ doc.uploadedAt | date:'dd MMM yyyy' }}</span>
              </div>
            </div>
            <span class="material-icons-outlined download-icon">download</span>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .me-container { padding: 24px; max-width: 800px; }
    .page-header { margin-bottom: 24px; }
    .back-link { display: inline-flex; align-items: center; gap: 4px; font-size: 13px; color: #6366f1; text-decoration: none; margin-bottom: 8px; }
    .back-link:hover { color: #4f46e5; }
    .page-title { font-size: 24px; font-weight: 700; color: #111827; margin: 0; }
    .page-subtitle { font-size: 14px; color: #6b7280; margin: 4px 0 0; }
    .loading-state { text-align: center; padding: 48px; color: #6b7280; }
    .spinner { width: 40px; height: 40px; border: 3px solid #e5e7eb; border-top-color: #6366f1; border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 16px; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .empty-card { background: #ffffff; border-radius: 12px; padding: 48px; text-align: center; color: #9ca3af; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
    .empty-icon { font-size: 48px; display: block; margin-bottom: 8px; }
    .doc-list { display: flex; flex-direction: column; gap: 12px; }
    .doc-card { display: flex; align-items: center; gap: 16px; background: #ffffff; border-radius: 12px; padding: 18px 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
    .doc-icon-wrap { width: 44px; height: 44px; background: #ede9fe; border-radius: 10px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .doc-icon { color: #6366f1; font-size: 22px; }
    .doc-info { flex: 1; }
    .doc-name { font-size: 15px; font-weight: 600; color: #111827; margin-bottom: 4px; }
    .doc-meta { display: flex; align-items: center; gap: 10px; }
    .doc-type-badge { background: #f3f4f6; color: #6b7280; padding: 2px 8px; border-radius: 6px; font-size: 11px; font-weight: 600; text-transform: uppercase; }
    .doc-date { font-size: 12px; color: #9ca3af; }
    .download-icon { color: #d1d5db; cursor: pointer; font-size: 20px; }
    .download-icon:hover { color: #6366f1; }
  `]
})
export class DocumentsComponent implements OnInit {
  documents: any[] = [];
  loading = true;

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.http.get<any>(`${environment.apiUrl}/me/documents`).subscribe({
      next: (res) => { this.documents = res.documents || []; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  getDocIcon(type: string): string {
    const t = (type || '').toLowerCase();
    if (t.includes('pdf')) return 'picture_as_pdf';
    if (t.includes('offer') || t.includes('letter')) return 'description';
    if (t.includes('id') || t.includes('identity')) return 'badge';
    if (t.includes('payslip') || t.includes('salary')) return 'receipt_long';
    return 'insert_drive_file';
  }
}
