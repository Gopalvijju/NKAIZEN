/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit } from '@angular/core';
import { SharedModule } from '@shared/shared.module';
import { HttpClient } from '@angular/common/http';
import { environment } from '@env/environment';

@Component({
  selector: 'nk-fleet-list',
  standalone: true,
  imports: [SharedModule],
  template: `
    <!-- eslint-disable @angular-eslint/template/label-has-associated-control, @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <div style="padding:24px;background:#f8fafc;min-height:100%">
      <div class="page-header animate-fade-in">
        <div>
          <h1 class="page-title">Fleet Hub</h1>
          <p class="page-subtitle">Vehicle registry, trip &amp; fuel logs, maintenance</p>
        </div>
        <button class="btn-primary" (click)="openRegister()">
          <span class="material-icons-outlined">add</span> Register Vehicle
        </button>
      </div>

      <!-- Summary -->
      <div class="summary-row" *ngIf="vehicles.length">
        <div class="sc"><div class="sc-val">{{vehicles.length}}</div><div class="sc-lbl">Total Vehicles</div></div>
        <div class="sc"><div class="sc-val" style="color:#16a34a">{{countBy('Available')}}</div><div class="sc-lbl">Available</div></div>
        <div class="sc"><div class="sc-val" style="color:#2563eb">{{countBy('On Trip')}}</div><div class="sc-lbl">On Trip</div></div>
        <div class="sc"><div class="sc-val" style="color:#d97706">{{countBy('Maintenance')}}</div><div class="sc-lbl">Maintenance</div></div>
      </div>

      <div class="grid-3 animate-fade-in">
        <div class="v-card" *ngFor="let v of vehicles">
          <div class="v-header">
            <span class="v-number">{{v.regNo || '—'}}</span>
            <span class="v-status" [class]="(v.status || '').toLowerCase().replace(' ','-')">{{v.status || 'Unknown'}}</span>
          </div>
          <div class="v-body">
            <h3>{{v.model || 'Vehicle'}}</h3>
            <div class="v-meta">
              <span><i class="material-icons">directions_car</i> {{v.type || '—'}}</span>
              <span><i class="material-icons">speed</i> {{(v.currentOdometer || 0) | number}} km</span>
            </div>
            <div class="v-meta" *ngIf="v.driverName"><span><i class="material-icons">person</i> {{v.driverName}}</span></div>
            <div class="health-bar"><div class="health-fill" [style.width.%]="v.fuelLevel || 0" [class.low]="(v.fuelLevel || 0) < 30"></div></div>
            <div class="health-label">Fuel Level: {{v.fuelLevel || 0}}%</div>
          </div>
          <div class="v-footer">
            <button class="btn-link" (click)="openTrip(v)">Log Trip</button>
            <button class="btn-link" (click)="openFuel(v)">Log Fuel</button>
            <button class="btn-link" (click)="viewHistory(v)">History</button>
          </div>
        </div>

        <div class="empty-state" *ngIf="loading"><p>Loading fleet…</p></div>
        <div class="empty-state" *ngIf="!loading && error"><p class="text-danger">{{error}}</p><button class="btn-link" (click)="load()">Retry</button></div>
        <div class="empty-state" *ngIf="!loading && !error && vehicles.length === 0"><p>No vehicles registered. Click “Register Vehicle”.</p></div>
      </div>

      <!-- Register modal -->
      <div class="modal-overlay" *ngIf="modal === 'register'" (click)="modal = null">
        <div class="modal-box" (click)="$event.stopPropagation()">
          <h2 class="modal-title">Register Vehicle</h2>
          <div class="form-grid">
            <label>Registration No *<input [(ngModel)]="form.regNo" placeholder="KA-01-AB-1234"></label>
            <label>Model<input [(ngModel)]="form.model" placeholder="Maruti Dzire"></label>
            <label>Type<select [(ngModel)]="form.type"><option>Sedan</option><option>SUV</option><option>Bus</option><option>Truck</option></select></label>
            <label>Driver Name<input [(ngModel)]="form.driverName" placeholder="Optional"></label>
            <label>Odometer (km)<input type="number" [(ngModel)]="form.currentOdometer" placeholder="0"></label>
            <label>Fuel Level (%)<input type="number" [(ngModel)]="form.fuelLevel" placeholder="100"></label>
          </div>
          <div class="modal-actions">
            <button class="btn-ghost" (click)="modal = null">Cancel</button>
            <button class="btn-primary" [disabled]="saving" (click)="saveVehicle()">{{saving ? 'Saving…' : 'Register'}}</button>
          </div>
        </div>
      </div>

      <!-- Trip modal -->
      <div class="modal-overlay" *ngIf="modal === 'trip'" (click)="modal = null">
        <div class="modal-box" (click)="$event.stopPropagation()">
          <h2 class="modal-title">Log Trip — {{active?.regNo}}</h2>
          <div class="form-grid">
            <label>Start Odometer<input type="number" [(ngModel)]="trip.startOdometer" [placeholder]="active?.currentOdometer"></label>
            <label>End Odometer *<input type="number" [(ngModel)]="trip.endOdometer"></label>
            <label class="full">Purpose<input [(ngModel)]="trip.purpose" placeholder="Staff transport, site visit…"></label>
          </div>
          <div class="modal-actions">
            <button class="btn-ghost" (click)="modal = null">Cancel</button>
            <button class="btn-primary" [disabled]="saving" (click)="saveTrip()">{{saving ? 'Saving…' : 'Log Trip'}}</button>
          </div>
        </div>
      </div>

      <!-- Fuel modal -->
      <div class="modal-overlay" *ngIf="modal === 'fuel'" (click)="modal = null">
        <div class="modal-box" (click)="$event.stopPropagation()">
          <h2 class="modal-title">Log Fuel — {{active?.regNo}}</h2>
          <div class="form-grid">
            <label>Litres *<input type="number" [(ngModel)]="fuel.litres"></label>
            <label>Cost (₹)<input type="number" [(ngModel)]="fuel.cost"></label>
            <label>Fuel Level After (%)<input type="number" [(ngModel)]="fuel.fuelLevel" placeholder="100"></label>
          </div>
          <div class="modal-actions">
            <button class="btn-ghost" (click)="modal = null">Cancel</button>
            <button class="btn-primary" [disabled]="saving" (click)="saveFuel()">{{saving ? 'Saving…' : 'Log Fuel'}}</button>
          </div>
        </div>
      </div>

      <!-- History slide-over -->
      <div class="overlay" *ngIf="modal === 'history'" (click)="modal = null"></div>
      <div class="slideover" *ngIf="modal === 'history'">
        <div class="so-h"><div><div class="so-t">{{active?.regNo}} History</div><div class="so-s">{{active?.model}}</div></div>
          <button class="close-x" (click)="modal = null">&times;</button></div>
        <div class="so-b">
          <div class="hist-row" *ngFor="let h of history">
            <span class="hist-type" [class.fuel]="h.type === 'fuel'">{{h.type || 'log'}}</span>
            <div><div style="font-size:13px;font-weight:600">{{h.purpose || h.note || (h.litres ? h.litres + ' L' : 'Entry')}}</div>
              <div style="font-size:11px;color:#64748b">{{h.startTime || h.createdAt | date:'medium'}}</div></div>
          </div>
          <div class="empty-cell" *ngIf="history.length === 0">No logs yet for this vehicle.</div>
        </div>
      </div>

      <div class="toast" *ngIf="toast">{{toast}}</div>
    </div>
  `,
  styles: [`
    .summary-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-top: 16px; }
    .sc { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.05); }
    .sc-val { font-size: 22px; font-weight: 800; color: #0f172a; }
    .sc-lbl { font-size: 12px; color: #64748b; margin-top: 4px; }
    .grid-3 { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 20px; margin-top: 16px; }
    .v-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.06); }
    .v-header { padding: 12px 20px; background: #f8fafc; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #f1f5f9; }
    .v-number { font-family: 'JetBrains Mono', monospace; font-weight: 800; color: #111827; }
    .v-status { font-size: 10px; font-weight: 900; text-transform: uppercase; padding: 2px 8px; border-radius: 10px; background: #e2e8f0; color: #475569; }
    .v-status.available { background: #ecfdf5; color: #059669; }
    .v-status.on-trip { background: #eff6ff; color: #2563eb; }
    .v-status.maintenance { background: #fffbeb; color: #d97706; }
    .v-body { padding: 20px; }
    .v-body h3 { margin: 0 0 12px; font-size: 18px; font-weight: 700; }
    .v-meta { display: flex; gap: 15px; font-size: 12px; color: #6b7280; margin-bottom: 12px; }
    .v-meta i { font-size: 14px; vertical-align: middle; margin-right: 4px; }
    .health-bar { height: 6px; background: #f1f5f9; border-radius: 3px; overflow: hidden; margin-top: 8px; }
    .health-fill { height: 100%; background: #10b981; }
    .health-fill.low { background: #f59e0b; }
    .health-label { font-size: 10px; font-weight: 700; color: #9ca3af; margin-top: 6px; }
    .v-footer { padding: 12px 20px; display: flex; justify-content: space-between; border-top: 1px solid #f1f5f9; }
    .btn-link { background: none; border: none; color: #2563eb; font-weight: 700; font-size: 12px; cursor: pointer; }
    .text-danger { color: #dc2626; }
    .form-grid label { font-size: 11px; font-weight: 700; color: #6b7280; text-transform: uppercase; display: flex; flex-direction: column; gap: 5px; }
    .form-grid label.full { grid-column: 1 / -1; }
    .form-grid input, .form-grid select { padding: 9px 11px; border: 1px solid #d1d5db; border-radius: 7px; font-size: 13px; font-weight: 400; text-transform: none; color: #111; }
    .overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.3); z-index: 900; }
    .slideover { position: fixed; top: 0; right: 0; width: 420px; max-width: 100vw; height: 100vh; background: #fff; z-index: 950; box-shadow: -4px 0 32px rgba(0,0,0,0.15); display: flex; flex-direction: column; }
    .so-h { padding: 24px; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; background: #f8fafc; }
    .so-t { font-size: 16px; font-weight: 800; color: #1e5fa8; } .so-s { font-size: 12px; color: #64748b; }
    .so-b { flex: 1; overflow-y: auto; padding: 16px 24px; }
    .hist-row { display: flex; gap: 12px; align-items: center; padding: 10px 0; border-bottom: 1px solid #f1f5f9; }
    .hist-type { font-size: 10px; font-weight: 800; text-transform: uppercase; padding: 3px 8px; border-radius: 8px; background: #eff6ff; color: #2563eb; }
    .hist-type.fuel { background: #fffbeb; color: #d97706; }
    .close-x { background: none; border: none; font-size: 26px; cursor: pointer; color: #9ca3af; }
    .toast { position: fixed; bottom: 24px; right: 24px; background: #16a34a; color: #fff; padding: 12px 18px; border-radius: 10px; font-size: 13px; font-weight: 600; box-shadow: 0 8px 24px rgba(0,0,0,0.15); }
  `]
})
export class FleetListComponent implements OnInit {
  vehicles: any[] = [];
  loading = true;
  error = '';
  modal: 'register' | 'trip' | 'fuel' | 'history' | null = null;
  active: any = null;
  form: any = { type: 'Sedan', fuelLevel: 100, currentOdometer: 0 };
  trip: any = {};
  fuel: any = {};
  history: any[] = [];
  saving = false;
  toast = '';

  constructor(private http: HttpClient) {}
  ngOnInit() { this.load(); }

  load() {
    this.loading = true; this.error = '';
    this.http.get<any>(`${environment.apiUrl}/vehicles`).subscribe({
      next: (res) => { this.vehicles = res.vehicles || []; this.loading = false; },
      error: (err) => { this.error = err.error?.error || 'Failed to load fleet.'; this.loading = false; }
    });
  }

  countBy(status: string): number { return this.vehicles.filter(v => v.status === status).length; }

  openRegister() { this.form = { type: 'Sedan', fuelLevel: 100, currentOdometer: 0 }; this.modal = 'register'; }
  openTrip(v: any) { this.active = v; this.trip = { startOdometer: v.currentOdometer }; this.modal = 'trip'; }
  openFuel(v: any) { this.active = v; this.fuel = { fuelLevel: 100 }; this.modal = 'fuel'; }

  saveVehicle() {
    if (!this.form.regNo?.trim()) { this.showToast('Registration No is required'); return; }
    this.saving = true;
    this.http.post(`${environment.apiUrl}/vehicles`, this.form).subscribe({
      next: () => { this.saving = false; this.modal = null; this.showToast('Vehicle registered'); this.load(); },
      error: (e: any) => { this.saving = false; this.showToast(e.error?.error || 'Failed to register'); }
    });
  }

  saveTrip() {
    if (!this.trip.endOdometer) { this.showToast('End Odometer is required'); return; }
    this.saving = true;
    this.http.post(`${environment.apiUrl}/vehicles/${this.active._id}/trip`, this.trip).subscribe({
      next: () => { this.saving = false; this.modal = null; this.showToast('Trip logged'); this.load(); },
      error: (e: any) => { this.saving = false; this.showToast(e.error?.error || 'Failed to log trip'); }
    });
  }

  saveFuel() {
    if (!this.fuel.litres) { this.showToast('Litres is required'); return; }
    this.saving = true;
    // Backend expects quantityLitres / cost
    const payload = { quantityLitres: this.fuel.litres, cost: this.fuel.cost, fuelLevel: this.fuel.fuelLevel };
    this.http.post(`${environment.apiUrl}/vehicles/${this.active._id}/fuel`, payload).subscribe({
      next: () => { this.saving = false; this.modal = null; this.showToast('Fuel logged'); this.load(); },
      error: (e: any) => { this.saving = false; this.showToast(e.error?.error || 'Failed to log fuel'); }
    });
  }

  viewHistory(v: any) {
    this.active = v; this.history = []; this.modal = 'history';
    this.http.get<any>(`${environment.apiUrl}/vehicles/${v._id}/history`).subscribe({
      next: (res) => { this.history = res.history || res.logs || []; },
      error: () => { this.history = []; }
    });
  }

  private showToast(msg: string) { this.toast = msg; setTimeout(() => this.toast = '', 3000); }
}
