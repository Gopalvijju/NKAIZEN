import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { SelectionService, Division, BranchOption } from '@core/services/selection.service';
import { AuthService } from '@core/services/auth.service';
import { ApiService } from '@core/services/api.service';
import { SharedModule } from '@shared/shared.module';

@Component({
  selector: 'nk-home',
  standalone: true,
  imports: [SharedModule],
  template: `
    <!-- eslint-disable @angular-eslint/template/label-has-associated-control, @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <div class="welcome-container">
      <div class="welcome-card animate-in">
        <div class="brand-section">
          <div class="logo-circle">NK</div>
          <h1>NKAIZEN</h1>
        </div>

        <div class="user-greeting">
          <h2>Welcome, {{authService.currentUser?.name || 'User'}}</h2>
          <p>{{authService.currentUser?.role | titlecase}} · {{authService.currentUser?.email}}</p>
        </div>

        <div class="selection-form">
          <div class="form-group">            <label>Business Unit</label>
            <select [(ngModel)]="selectedBU">
              <option [ngValue]="null">-- Please Select --</option>
              <option value="IT">IT</option>
              <option value="Non-IT">Non-IT</option>
            </select>
          </div>

          <div class="form-group">            <label>Branch Location</label>
            <select [(ngModel)]="selectedBranch" [disabled]="loadingBranches">
              <option [ngValue]="null">
                {{ loadingBranches ? 'Loading…' : '-- Please Select --' }}
              </option>
              <option *ngFor="let b of branches" [ngValue]="b">
                {{b.name}} ({{b.location}})
              </option>
            </select>
            <small class="hint" *ngIf="!loadingBranches && branches.length > 0">
              Showing {{branches.length}} subscribed location(s)
            </small>
          </div>

          <button
            class="proceed-btn"
            [disabled]="!selectedBU || !selectedBranch || loadingBranches"
            (click)="proceed()">
            Enter Dashboard
          </button>
        </div>

        <div class="footer-note">Please select your active context to proceed</div>
      </div>
    </div>
  `,
  styles: [`
    .welcome-container {
      position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
      background: #f4f7fe; display: flex; align-items: center; justify-content: center;
      z-index: 9999; font-family: 'Inter', system-ui, -apple-system, sans-serif;
    }
    .welcome-card {
      width: 100%; max-width: 480px; background: #ffffff;
      padding: 40px; border-radius: 20px;
      box-shadow: 0 20px 40px rgba(0,0,0,0.05); text-align: center;
    }
    .brand-section { margin-bottom: 30px; display: flex; flex-direction: column; align-items: center; }
    .logo-circle {
      width: 60px; height: 60px; background: #2D2580; color: #fff;
      display: flex; align-items: center; justify-content: center;
      font-weight: 800; font-size: 24px; border-radius: 50%; margin-bottom: 12px;
    }
    .brand-section h1 { font-size: 20px; font-weight: 800; color: #1a1d2e; margin: 0; letter-spacing: 2px; }
    .user-greeting { margin-bottom: 40px; }
    .user-greeting h2 { font-size: 24px; font-weight: 700; color: #1a1d2e; margin: 0 0 8px; }
    .user-greeting p { font-size: 14px; color: #64748b; margin: 0; }
    .selection-form { display: flex; flex-direction: column; gap: 24px; text-align: left; }
    .form-group { display: flex; flex-direction: column; gap: 8px; }
    .form-group label { font-size: 13px; font-weight: 600; color: #475569; }
    .hint { font-size: 11px; color: #94a3b8; }
    select {
      width: 100%; padding: 12px 16px; border-radius: 10px;
      border: 1px solid #e2e8f0; background: #f8fafc;
      font-size: 15px; color: #1e293b; outline: none; transition: 0.2s;
    }
    select:focus { border-color: #2D2580; background: #fff; box-shadow: 0 0 0 3px rgba(45,37,128,0.1); }
    select:disabled { opacity: 0.6; cursor: not-allowed; }
    .proceed-btn {
      width: 100%; padding: 14px; border-radius: 10px; border: none;
      background: #2D2580; color: #fff; font-size: 16px; font-weight: 600;
      cursor: pointer; transition: 0.2s; margin-top: 10px;
    }
    .proceed-btn:hover:not(:disabled) { background: #1e185a; transform: translateY(-1px); }
    .proceed-btn:disabled { background: #94a3b8; cursor: not-allowed; }
    .footer-note { margin-top: 30px; font-size: 12px; color: #94a3b8; font-weight: 500; }
    .animate-in { animation: fadeIn 0.5s ease-out; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
  `]
})
export class HomeComponent implements OnInit {
  selectedBU: Division | null = null;
  selectedBranch: BranchOption | null = null;
  branches: BranchOption[] = [];
  loadingBranches = true;

  constructor(
    public authService: AuthService,
    private selectionService: SelectionService,
    private api: ApiService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.api.get<{ branches: BranchOption[] }>('/auth/branches').subscribe({
      next: (res) => {
        this.branches = res.branches || [];
        if (this.branches.length === 0) {
          this.branches = [
            { name: 'Main Office', location: 'Head Office' },
            { name: 'Branch Office', location: 'Regional' }
          ];
        }
        this.loadingBranches = false;
      },
      error: () => {
        // Fallback if API unavailable
        this.branches = [
          { name: 'Hyderabad HQ',  location: 'Hyderabad' },
          { name: 'Mumbai Office', location: 'Mumbai' },
          { name: 'Karnataka Hub', location: 'Karnataka' }
        ];
        this.loadingBranches = false;
      }
    });
  }

  proceed(): void {
    if (this.selectedBU && this.selectedBranch) {
      this.selectionService.setDivision(this.selectedBU);
      this.selectionService.setBranch(this.selectedBranch);
      this.router.navigate(['/dashboard']);
    }
  }
}
