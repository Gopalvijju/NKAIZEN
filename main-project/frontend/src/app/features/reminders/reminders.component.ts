import { Component, OnInit } from '@angular/core';
import { SharedModule } from '@shared/shared.module';
import { Router } from '@angular/router';
import { AuthService } from '@core/services/auth.service';


@Component({
  selector: 'nk-reminders',
  standalone: true,
  imports: [SharedModule],
  template: `
    <div class="reminders-overlay">
      <div class="reminders-container">
        <header class="reminders-header">
          <div class="header-left">
            <span class="material-icons-outlined brand-icon">notifications_active</span>
            <h1>Important Reminders</h1>
          </div>
          <button class="close-btn" (click)="proceed()">
            Skip to Dashboard <span class="material-icons-outlined">arrow_forward</span>
          </button>
        </header>

        <div class="reminders-grid">
          <!-- Compliance Section -->
          <section class="reminder-section">
            <h2 class="section-title">Statutory Compliance</h2>
            <div class="reminder-card critical">
              <span class="material-icons-outlined">event_busy</span>
              <div class="card-content">
                <h3>PF/ESI Monthly Filing</h3>
                <p>Due in 2 days (15th of the month)</p>
                <span class="badge">Critical</span>
              </div>
            </div>
            <div class="reminder-card warning">
              <span class="material-icons-outlined">receipt_long</span>
              <div class="card-content">
                <h3>GST Return (GSTR-3B)</h3>
                <p>Prepare data for filing by 20th</p>
                <span class="badge">Warning</span>
              </div>
            </div>
          </section>

          <!-- Employee Milestones -->
          <section class="reminder-section">
            <h2 class="section-title">Employee Milestones</h2>
            <div class="reminder-card info">
              <span class="material-icons-outlined">cake</span>
              <div class="card-content">
                <h3>Birthdays Today</h3>
                <p>Rahul S., Anita K. (2 Employees)</p>
                <button class="action-link">Wish Them</button>
              </div>
            </div>
            <div class="reminder-card info">
              <span class="material-icons-outlined">celebration</span>
              <div class="card-content">
                <h3>Work Anniversaries</h3>
                <p>Suresh M. (5 Years), Priya V. (2 Years)</p>
                <button class="action-link">Celebrate</button>
              </div>
            </div>
          </section>

          <!-- Operational Alerts -->
          <section class="reminder-section">
            <h2 class="section-title">Operational Alerts</h2>
            <div class="reminder-card critical">
              <span class="material-icons-outlined">assignment_late</span>
              <div class="card-content">
                <h3>Pending Site Deployments</h3>
                <p>3 Sites requiring manpower allocation</p>
                <button class="action-link">View Details</button>
              </div>
            </div>
            <div class="reminder-card warning">
              <span class="material-icons-outlined">inventory_2</span>
              <div class="card-content">
                <h3>Low Inventory: IT Assets</h3>
                <p>Laptops & Keyboards below threshold</p>
                <button class="action-link">Restock</button>
              </div>
            </div>
          </section>

          <!-- Finance Section -->
          <section class="reminder-section">
            <h2 class="section-title">Finance & Billing</h2>
            <div class="reminder-card warning">
              <span class="material-icons-outlined">payments</span>
              <div class="card-content">
                <h3>Unpaid Invoices</h3>
                <p>₹4.2L Overdue from 3 Clients</p>
                <button class="action-link">Follow Up</button>
              </div>
            </div>
          </section>
        </div>

        <footer class="reminders-footer">
          <p>These reminders are based on your role as <strong>{{authService.currentUser?.role | titlecase}}</strong></p>
          <button class="primary-btn" (click)="proceed()">Acknowledge & Continue</button>
        </footer>
      </div>
    </div>
  `,
  styles: [`
    .reminders-overlay {
      position: fixed; top: 0; left: 0; width: 100%; height: 100%;
      background: linear-gradient(135deg, rgba(45, 37, 128, 0.95), rgba(15, 110, 86, 0.95));
      display: flex; align-items: center; justify-content: center; z-index: 1000;
      backdrop-filter: blur(8px); padding: 20px;
    }
    .reminders-container {
      width: 100%; max-width: 1000px; max-height: 90vh;
      background: #fff; border-radius: 20px; overflow-y: auto;
      box-shadow: 0 25px 50px rgba(0,0,0,0.3);
      display: flex; flex-direction: column;
    }
    .reminders-header {
      padding: 30px; border-bottom: 1px solid #f0f2f8;
      display: flex; align-items: center; justify-content: space-between;
      position: sticky; top: 0; background: #fff; z-index: 10;
    }
    .header-left { display: flex; align-items: center; gap: 15px; }
    .brand-icon { color: #2D2580; font-size: 32px; }
    .reminders-header h1 { font-size: 24px; font-weight: 700; color: #1a1d2e; margin: 0; }
    .close-btn {
      background: none; border: none; color: #534AB7; font-weight: 600;
      display: flex; align-items: center; gap: 8px; cursor: pointer;
    }
    .reminders-grid {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: 30px; padding: 30px;
    }
    .section-title { font-size: 14px; font-weight: 700; color: #8a90a8; text-transform: uppercase; margin-bottom: 15px; letter-spacing: 1px; }
    .reminder-card {
      display: flex; gap: 15px; padding: 20px; border-radius: 12px;
      background: #f8faff; border-left: 4px solid #534AB7; margin-bottom: 15px;
      transition: transform 0.2s;
    }
    .reminder-card:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
    .reminder-card .material-icons-outlined { color: #534AB7; font-size: 24px; }
    .reminder-card.critical { border-left-color: #e05252; background: #fff5f5; }
    .reminder-card.critical .material-icons-outlined { color: #e05252; }
    .reminder-card.warning { border-left-color: #f5a623; background: #fffaf2; }
    .reminder-card.warning .material-icons-outlined { color: #f5a623; }
    
    .card-content h3 { font-size: 16px; font-weight: 600; color: #1a1d2e; margin: 0 0 5px; }
    .card-content p { font-size: 13px; color: #4a4f6a; margin: 0 0 10px; }
    .badge { font-size: 10px; font-weight: 700; padding: 2px 8px; border-radius: 4px; text-transform: uppercase; }
    .critical .badge { background: #e05252; color: #fff; }
    .warning .badge { background: #f5a623; color: #fff; }
    
    .action-link {
      background: none; border: none; color: #534AB7; font-size: 13px;
      font-weight: 600; padding: 0; cursor: pointer; text-decoration: underline;
    }

    .reminders-footer {
      padding: 30px; border-top: 1px solid #f0f2f8; text-align: center;
      background: #f8faff;
    }
    .reminders-footer p { font-size: 14px; color: #4a4f6a; margin-bottom: 20px; }
    .primary-btn {
      padding: 14px 40px; border-radius: 10px; border: none;
      background: linear-gradient(135deg, #2D2580, #0F6E56);
      color: #fff; font-size: 16px; font-weight: 600; cursor: pointer;
      box-shadow: 0 10px 20px rgba(45, 37, 128, 0.2);
    }
    .primary-btn:hover { opacity: 0.9; }

    @media (max-width: 600px) {
      .reminders-overlay { padding: 10px; }
      .reminders-grid { grid-template-columns: 1fr; padding: 20px; }
    }
  `]
})
export class RemindersComponent implements OnInit {
  constructor(public authService: AuthService, private router: Router) {}

  ngOnInit(): void {
    // Scroll to top
    window.scrollTo(0, 0);
  }

  proceed(): void {
    this.router.navigate(['/dashboard']);
  }
}
