/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit, OnDestroy } from '@angular/core';
import { SharedModule } from '@shared/shared.module';
import { ApiService } from '@core/services/api.service';

@Component({
  selector: 'nk-war-room',
  standalone: true,
  imports: [SharedModule],
  template: `
    <!-- eslint-disable @angular-eslint/template/label-has-associated-control, @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <div class="war-room-container animate-fade-in">
      <div class="side-panel">
        <header class="panel-header">
          <h2>C2 War Room</h2>
          <p>Command & Control · Live Site Monitoring</p>
        </header>

        <div class="stats-summary">
          <div class="stat-mini critical">
            <span class="val">{{criticalCount}}</span>
            <span class="label">Critical Sites</span>
          </div>
          <div class="stat-mini warning">
            <span class="val">{{warningCount}}</span>
            <span class="label">Warning</span>
          </div>
          <div class="stat-mini healthy">
            <span class="val">{{healthyCount}}</span>
            <span class="label">Healthy</span>
          </div>
        </div>        <div class="site-list">
          <div class="site-card" *ngFor="let s of healthData" [class]="s.status" (click)="selectSite(s)">
            <div class="status-indicator"></div>
            <div class="site-info">
              <div class="site-name">{{s.siteName}}</div>
              <div class="site-stats">
                <span>Deployment: {{s.present}}/{{s.sanctioned}}</span>
                <span *ngIf="s.incidents > 0" class="incident-badge">🚨 {{s.incidents}} Incident</span>
              </div>
            </div>
            <div class="health-score">{{s.healthScore}}%</div>
          </div>
        </div>
      </div>

      <div class="map-view">
        <div class="map-overlay-top">
          <div class="search-bar">
            <span class="material-icons-outlined">search</span>
            <input type="text" placeholder="Search site or supervisor...">
          </div>
          <div class="live-clock">{{currentTime | date:'HH:mm:ss'}} | LIVE</div>
        </div>

        <!-- Placeholder for Interactive Map (e.g., Leaflet or Google Maps) -->
        <div class="map-placeholder">
          <div class="map-marker" *ngFor="let s of healthData" 
               [style.top.%]="getMapPos(s).y" [style.left.%]="getMapPos(s).x"
               [class]="s.status" [class.pulse]="s.status === 'critical'">
            <div class="marker-dot"></div>
            <div class="marker-label">{{s.siteName}}</div>
          </div>
          <div class="map-bg-text">OPERATIONAL GEOMAP VIEW</div>
        </div>

        <div class="map-overlay-bottom" *ngIf="selectedSite">
          <div class="selected-site-detail card">
            <div class="detail-header">
              <h3>{{selectedSite.siteName}}</h3>
              <span class="badge" [class]="selectedSite.status">{{selectedSite.status | uppercase}}</span>
            </div>
            <div class="detail-grid">              <div class="d-item">
                <label>Attendance</label>
                <div class="val">{{selectedSite.present}} / {{selectedSite.sanctioned}}</div>
              </div>              <div class="d-item">
                <label>Planned Roster</label>
                <div class="val">{{selectedSite.planned}}</div>
              </div>              <div class="d-item">
                <label>Active Incidents</label>
                <div class="val">{{selectedSite.incidents}}</div>
              </div>
            </div>
            <div class="detail-actions">
              <button class="btn-primary">Dispatch QRT</button>
              <button class="btn-secondary">Call Supervisor</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .war-room-container { display: flex; height: calc(100vh - 56px); background: #0b0e14; color: #fff; }
    
    .side-panel { width: 340px; border-right: 1px solid #232a35; display: flex; flex-direction: column; background: #151921; }
    .panel-header { padding: 20px; border-bottom: 1px solid #232a35; }
    .panel-header h2 { font-size: 18px; font-weight: 700; color: #fff; margin-bottom: 4px; }
    .panel-header p { font-size: 11px; color: #8a90a8; text-transform: uppercase; letter-spacing: 0.05em; }

    .stats-summary { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1px; background: #232a35; }
    .stat-mini { padding: 15px 10px; background: #151921; text-align: center; }
    .stat-mini .val { display: block; font-size: 20px; font-weight: 700; margin-bottom: 2px; }
    .stat-mini .label { font-size: 9px; text-transform: uppercase; opacity: 0.6; }
    .stat-mini.critical .val { color: #ff4d4d; }
    .stat-mini.warning .val { color: #ffaa00; }
    .stat-mini.healthy .val { color: #00e676; }

    .site-list { flex: 1; overflow-y: auto; padding: 10px; }
    .site-card { display: flex; align-items: center; gap: 12px; padding: 12px; border-radius: 8px; margin-bottom: 8px; cursor: pointer; background: rgba(255,255,255,0.03); border: 1px solid transparent; transition: 0.2s; }
    .site-card:hover { background: rgba(255,255,255,0.07); }
    .site-card.healthy { border-left: 4px solid #00e676; }
    .site-card.warning { border-left: 4px solid #ffaa00; }
    .site-card.critical { border-left: 4px solid #ff4d4d; background: rgba(255,77,77,0.05); }
    
    .status-indicator { width: 8px; height: 8px; border-radius: 50%; }
    .healthy .status-indicator { background: #00e676; box-shadow: 0 0 8px #00e676; }
    .warning .status-indicator { background: #ffaa00; box-shadow: 0 0 8px #ffaa00; }
    .critical .status-indicator { background: #ff4d4d; box-shadow: 0 0 8px #ff4d4d; }

    .site-info { flex: 1; }
    .site-name { font-size: 13px; font-weight: 600; margin-bottom: 2px; }
    .site-stats { font-size: 11px; opacity: 0.6; display: flex; gap: 8px; }
    .incident-badge { color: #ff4d4d; font-weight: 700; }
    .health-score { font-size: 14px; font-weight: 700; opacity: 0.8; }

    .map-view { flex: 1; position: relative; background: #0b0e14; overflow: hidden; }
    .map-overlay-top { position: absolute; top: 20px; left: 20px; right: 20px; display: flex; justify-content: space-between; z-index: 10; }
    .search-bar { background: rgba(21, 25, 33, 0.8); backdrop-filter: blur(10px); padding: 8px 16px; border-radius: 30px; display: flex; align-items: center; gap: 10px; width: 300px; border: 1px solid #232a35; }
    .search-bar input { background: transparent; border: none; color: #fff; outline: none; font-size: 13px; flex: 1; }
    .live-clock { background: #ff4d4d; color: #fff; padding: 6px 14px; border-radius: 4px; font-size: 11px; font-weight: 700; letter-spacing: 0.05em; }

    .map-placeholder { width: 100%; height: 100%; position: relative; background-image: radial-gradient(#232a35 1px, transparent 1px); background-size: 30px 30px; }
    .map-bg-text { position: absolute; bottom: 40px; right: 40px; font-size: 48px; font-weight: 900; opacity: 0.03; pointer-events: none; }
    
    .map-marker { position: absolute; transform: translate(-50%, -50%); cursor: pointer; z-index: 5; }
    .marker-dot { width: 12px; height: 12px; border-radius: 50%; border: 2px solid #fff; }
    .marker-label { position: absolute; top: 100%; left: 50%; transform: translateX(-50%); white-space: nowrap; font-size: 10px; font-weight: 600; margin-top: 4px; background: rgba(0,0,0,0.7); padding: 2px 6px; border-radius: 4px; pointer-events: none; }
    
    .map-marker.healthy .marker-dot { background: #00e676; box-shadow: 0 0 15px #00e676; }
    .map-marker.warning .marker-dot { background: #ffaa00; box-shadow: 0 0 15px #ffaa00; }
    .map-marker.critical .marker-dot { background: #ff4d4d; box-shadow: 0 0 15px #ff4d4d; }
    
    .pulse { animation: marker-pulse 1.5s infinite; }
    @keyframes marker-pulse { 0% { transform: translate(-50%, -50%) scale(1); opacity: 1; } 50% { transform: translate(-50%, -50%) scale(1.5); opacity: 0.7; } 100% { transform: translate(-50%, -50%) scale(1); opacity: 1; } }

    .map-overlay-bottom { position: absolute; bottom: 20px; left: 20px; z-index: 10; width: 320px; }
    .selected-site-detail { background: #151921; border: 1px solid #232a35; padding: 18px; }
    .detail-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px; }
    .detail-header h3 { font-size: 16px; margin: 0; }
    .detail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 20px; }
    .d-item label { font-size: 10px; color: #8a90a8; text-transform: uppercase; display: block; margin-bottom: 4px; }
    .d-item .val { font-size: 14px; font-weight: 600; }
    .detail-actions { display: flex; gap: 10px; }
    .detail-actions button { flex: 1; padding: 8px; font-size: 12px; border-radius: 4px; cursor: pointer; }
    .btn-primary { background: #ff4d4d; color: #fff; border: none; font-weight: 700; }
    .btn-secondary { background: #232a35; color: #fff; border: none; }

    .badge { padding: 3px 8px; border-radius: 4px; font-size: 9px; font-weight: 700; }
    .badge.healthy { background: rgba(0,230,118,0.2); color: #00e676; }
    .badge.warning { background: rgba(255,170,0,0.2); color: #ffaa00; }
    .badge.critical { background: rgba(255,77,77,0.2); color: #ff4d4d; }
  `]
})
export class WarRoomComponent implements OnInit, OnDestroy {
  healthData: any[] = [];
  selectedSite: any = null;
  currentTime = new Date();
  private timer: any;
  private clockTimer: any;

  criticalCount = 0;
  warningCount = 0;
  healthyCount = 0;

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.loadHealth();
    this.timer = setInterval(() => this.loadHealth(), 10000); // Refresh every 10s
    this.clockTimer = setInterval(() => this.currentTime = new Date(), 1000);
  }

  ngOnDestroy() {
    if (this.timer) clearInterval(this.timer);
    if (this.clockTimer) clearInterval(this.clockTimer);
  }

  loadHealth() {
    this.api.get('/operations/war-room').subscribe((res: any) => {
      this.healthData = res.health;
      this.calculateStats();
      if (!this.selectedSite && this.healthData.length > 0) {
        // Find first critical site to show by default
        const critical = this.healthData.find(s => s.status === 'critical');
        this.selectedSite = critical || this.healthData[0];
      }
    });
  }

  calculateStats() {
    this.criticalCount = this.healthData.filter(s => s.status === 'critical').length;
    this.warningCount = this.healthData.filter(s => s.status === 'warning').length;
    this.healthyCount = this.healthData.filter(s => s.status === 'healthy').length;
  }

  selectSite(site: any) {
    this.selectedSite = site;
  }

  getMapPos(site: any) {
    // Deterministic pseudo-random positions for the demo map
    const seed = site.siteName.length;
    return {
      x: 20 + (seed * 7) % 60,
      y: 20 + (seed * 11) % 60
    };
  }
}
