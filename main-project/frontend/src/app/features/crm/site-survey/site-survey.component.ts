/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CrmService } from '@core/services/crm.service';
import { NotificationService } from '@core/services/notification.service';
import { SharedModule } from '@shared/shared.module';

@Component({
  selector: 'nk-site-survey',
  standalone: true,
  imports: [SharedModule],
  template: `
    <!-- eslint-disable @angular-eslint/template/label-has-associated-control, @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <div class="survey-container animate-fade-in">
      <header class="survey-header">
        <div class="header-left">
          <button class="btn-back" (click)="goBack()">
            <span class="material-icons">arrow_back</span>
          </button>
          <div>
            <h1>Mobilization Site Survey</h1>
            <p>Non-IT Operational Audit · Lead: {{lead?.companyName}}</p>
          </div>
        </div>
        <div class="header-actions">
          <button class="btn-outline" (click)="saveDraft()">
            <span class="material-icons-outlined">save</span> Save Draft
          </button>
          <button class="btn-primary" (click)="submitSurvey()">
            <span class="material-icons-outlined">send</span> Submit Final
          </button>
        </div>
      </header>

      <div class="survey-layout">
        <!-- Sidebar Navigation -->        <nav class="survey-nav">
          <a class="nav-item" [class.active]="activeSection === 'general'" (click)="activeSection = 'general'">
            <span class="material-icons-outlined">info</span> General Info          </a>
          <a class="nav-item" [class.active]="activeSection === 'manpower'" (click)="activeSection = 'manpower'">
            <span class="material-icons-outlined">groups</span> Manpower Sizing          </a>
          <a class="nav-item" [class.active]="activeSection === 'risk'" (click)="activeSection = 'risk'">
            <span class="material-icons-outlined">report_problem</span> Risk Assessment          </a>
          <a class="nav-item" [class.active]="activeSection === 'photos'" (click)="activeSection = 'photos'">
            <span class="material-icons-outlined">photo_camera</span> Site Photos
          </a>
        </nav>

        <!-- Main Content -->
        <main class="survey-main card">
          <!-- Section: General -->
          <div *ngIf="activeSection === 'general'" class="section animate-slide-in">
            <h2>General Site Information</h2>
            <div class="form-grid">              <div class="form-group">
                <label>Confirmed Site Name</label>
                <input type="text" [(ngModel)]="survey.siteName">
              </div>              <div class="form-group">
                <label>Operational Address</label>
                <textarea rows="3" [(ngModel)]="survey.siteAddress"></textarea>
              </div>              <div class="form-group">
                <label>GPS Coordinates</label>
                <div class="gps-box">
                  <input type="text" placeholder="Lat" [(ngModel)]="survey.geolocation.lat">
                  <input type="text" placeholder="Lng" [(ngModel)]="survey.geolocation.lng">
                  <button class="btn-gps" (click)="getLocation()">
                    <span class="material-icons">my_location</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- Section: Manpower -->
          <div *ngIf="activeSection === 'manpower'" class="section animate-slide-in">
            <div class="section-header">
              <h2>Post-wise Manpower Sizing</h2>
              <button class="btn-add-sm" (click)="addPost()">
                <span class="material-icons">add</span> Add Post
              </button>
            </div>
            <table class="survey-table">
              <thead>
                <tr>
                  <th>Post Name</th>
                  <th>Shifts</th>
                  <th>Strength/Shift</th>
                  <th>Total</th>
                  <th>Grade</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let p of survey.manpowerRequirements; let i = index">
                  <td><input type="text" [(ngModel)]="p.postName" placeholder="Main Gate"></td>
                  <td><input type="number" [(ngModel)]="p.shifts" (change)="calcTotal(p)"></td>
                  <td><input type="number" [(ngModel)]="p.strengthPerShift" (change)="calcTotal(p)"></td>
                  <td><strong>{{p.totalStrength}}</strong></td>
                  <td>
                    <select [(ngModel)]="p.grade">
                      <option value="Unskilled">Unskilled</option>
                      <option value="Semiskilled">Semiskilled</option>
                      <option value="Skilled">Skilled</option>
                    </select>
                  </td>
                  <td>
                    <button class="btn-del" (click)="removePost(i)">
                      <span class="material-icons">close</span>
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- Section: Risk -->
          <div *ngIf="activeSection === 'risk'" class="section animate-slide-in">
            <div class="section-header">
              <h2>Site Risk Assessment</h2>
              <button class="btn-add-sm" (click)="addRisk()">
                <span class="material-icons">add</span> Add Observation
              </button>
            </div>
            <div class="risk-list">
              <div class="risk-item" *ngFor="let r of survey.risks; let i = index">
                <div class="risk-head">
                  <select [(ngModel)]="r.category">
                    <option value="Perimeter">Perimeter</option>
                    <option value="Fire">Fire Safety</option>
                    <option value="Entry/Exit">Entry/Exit</option>
                    <option value="Lighting">Lighting</option>
                    <option value="Surveillance">Surveillance</option>
                  </select>
                  <select [(ngModel)]="r.severity" [class]="r.severity.toLowerCase()">
                    <option value="Low">Low Risk</option>
                    <option value="Medium">Medium Risk</option>
                    <option value="High">High Risk</option>
                    <option value="Critical">Critical</option>
                  </select>
                  <button class="btn-del" (click)="removeRisk(i)"><span class="material-icons">delete</span></button>
                </div>
                <textarea placeholder="Finding details..." [(ngModel)]="r.finding"></textarea>
                <input type="text" placeholder="Recommendation..." [(ngModel)]="r.recommendation">
              </div>
            </div>
          </div>

          <!-- Section: Photos -->
          <div *ngIf="activeSection === 'photos'" class="section animate-slide-in">
            <h2>Site Visual Evidence</h2>
            <div class="photo-grid">
               <div class="upload-box">
                 <span class="material-icons">cloud_upload</span>
                 <p>Upload Site Photo</p>
                 <input type="file" (change)="onUpload($event)">
               </div>
               <div class="photo-card" *ngFor="let img of survey.attachments">
                 <img [src]="img.url">
                 <div class="photo-info">{{img.name}}</div>
               </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  `,
  styles: [`
    .survey-container { padding: 30px; background: #f8fafc; min-height: 100vh; }
    .survey-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
    .header-left { display: flex; align-items: center; gap: 16px; }
    .header-left h1 { margin: 0; font-size: 22px; font-weight: 800; }
    .header-left p { margin: 0; color: #64748b; font-size: 14px; }
    
    .btn-back { background: #fff; border: 1px solid #e2e8f0; padding: 8px; border-radius: 8px; cursor: pointer; }
    .btn-primary { background: #2563eb; color: #fff; border: none; padding: 10px 20px; border-radius: 8px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 8px; }
    .btn-outline { background: #fff; border: 1px solid #e2e8f0; padding: 10px 20px; border-radius: 8px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 8px; }

    .survey-layout { display: grid; grid-template-columns: 240px 1fr; gap: 24px; }
    .survey-nav { display: flex; flex-direction: column; gap: 8px; }
    .nav-item { padding: 12px 16px; border-radius: 8px; color: #64748b; cursor: pointer; font-weight: 600; display: flex; align-items: center; gap: 12px; transition: 0.2s; }
    .nav-item:hover { background: #f1f5f9; color: #1e293b; }
    .nav-item.active { background: #2563eb; color: #fff; }

    .card { background: #fff; border-radius: 16px; padding: 30px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); border: 1px solid #e2e8f0; }
    .section h2 { margin-top: 0; font-size: 18px; color: #1e293b; margin-bottom: 24px; }
    
    .form-grid { display: flex; flex-direction: column; gap: 20px; max-width: 600px; }
    .form-group { display: flex; flex-direction: column; gap: 6px; }
    .form-group label { font-size: 13px; font-weight: 700; color: #475569; }
    .form-group input, .form-group textarea, .form-group select { padding: 10px; border: 1px solid #e2e8f0; border-radius: 8px; font-size: 14px; }

    .gps-box { display: flex; gap: 10px; }
    .btn-gps { background: #f1f5f9; border: 1px solid #e2e8f0; border-radius: 8px; padding: 0 10px; cursor: pointer; }

    .section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
    .btn-add-sm { background: #f8fafc; border: 1px solid #e2e8f0; padding: 6px 12px; border-radius: 6px; font-size: 12px; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 4px; }

    .survey-table { width: 100%; border-collapse: collapse; }
    .survey-table th { text-align: left; padding: 12px; font-size: 12px; color: #64748b; text-transform: uppercase; border-bottom: 1px solid #f1f5f9; }
    .survey-table td { padding: 10px; border-bottom: 1px solid #f1f5f9; }
    .survey-table input { width: 100%; border: none; background: #f8fafc; padding: 6px; border-radius: 4px; font-size: 14px; }

    .risk-list { display: flex; flex-direction: column; gap: 20px; }
    .risk-item { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; display: flex; flex-direction: column; gap: 12px; }
    .risk-head { display: flex; gap: 12px; align-items: center; }
    .risk-head select { flex: 1; padding: 8px; border: 1px solid #e2e8f0; border-radius: 6px; }
    .severity.critical { border-color: #ef4444; color: #ef4444; font-weight: 800; }
    .risk-item textarea { width: 100%; padding: 10px; border: 1px solid #e2e8f0; border-radius: 8px; font-size: 13px; }

    .photo-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 16px; }
    .upload-box { border: 2px dashed #e2e8f0; border-radius: 12px; height: 150px; display: flex; flex-direction: column; align-items: center; justify-content: center; position: relative; cursor: pointer; }
    .upload-box input { position: absolute; opacity: 0; width: 100%; height: 100%; cursor: pointer; }
    .upload-box p { font-size: 12px; color: #94a3b8; }
    .photo-card img { width: 100%; height: 120px; object-fit: cover; border-radius: 8px; }

    .animate-slide-in { animation: slideIn 0.3s ease-out; }
    @keyframes slideIn { from { transform: translateY(10px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
  `]
})
export class SiteSurveyComponent implements OnInit {
  activeSection = 'general';
  leadId: string | null = null;
  lead: any;
  survey: any = {
    siteName: '',
    siteAddress: '',
    geolocation: { lat: 0, lng: 0 },
    manpowerRequirements: [],
    risks: [],
    attachments: [],
    status: 'draft'
  };

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private crm: CrmService,
    private notify: NotificationService
  ) {}

  ngOnInit() {
    this.leadId = this.route.snapshot.paramMap.get('leadId');
    if (this.leadId) {
      this.loadLeadAndSurvey();
    }
  }

  loadLeadAndSurvey() {
    this.crm.getLeads({ id: this.leadId }).subscribe(res => {
      this.lead = res.leads[0];
      if (this.lead) {
        this.survey.siteName = this.lead.companyName;
        this.survey.siteAddress = this.lead.address;
        this.loadExistingSurvey();
      }
    });
  }

  loadExistingSurvey() {
    this.crm.getSurveyByLead(this.leadId!).subscribe(res => {
      if (res) this.survey = res;
    });
  }

  addPost() {
    this.survey.manpowerRequirements.push({ postName: '', shifts: 3, strengthPerShift: 1, totalStrength: 3, grade: 'Unskilled' });
  }

  calcTotal(p: any) {
    p.totalStrength = (p.shifts || 0) * (p.strengthPerShift || 0);
  }

  removePost(i: number) { this.survey.manpowerRequirements.splice(i, 1); }

  addRisk() {
    this.survey.risks.push({ category: 'Perimeter', finding: '', severity: 'Medium', recommendation: '' });
  }

  removeRisk(i: number) { this.survey.risks.splice(i, 1); }

  getLocation() {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(pos => {
        this.survey.geolocation.lat = pos.coords.latitude;
        this.survey.geolocation.lng = pos.coords.longitude;
        this.notify.success('GPS Coordinates Captured');
      });
    }
  }

  saveDraft() {
    this.survey.leadId = this.leadId;
    this.crm.saveSurvey(this.survey).subscribe({
      next: (res) => {
        this.survey._id = res._id;
        this.notify.success('Draft Saved Successfully');
      },
      error: () => this.notify.error('Failed to save draft')
    });
  }

  submitSurvey() {
    this.survey.status = 'submitted';
    this.survey.submittedAt = new Date();
    this.saveDraft();
    this.notify.success('Survey Submitted for Review');
    this.router.navigate(['/crm/leads']);
  }

  onUpload(_event: any) {
    // Mock upload
    this.notify.info('Uploading photo...');
    setTimeout(() => {
      this.survey.attachments.push({
        name: 'Site Entry',
        url: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=400',
        category: 'Entry'
      });
    }, 1000);
  }

  goBack() { this.router.navigate(['/crm/leads']); }
}
