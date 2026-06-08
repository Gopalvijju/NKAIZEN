import { Component, OnInit } from '@angular/core';
import { SharedModule } from '@shared/shared.module';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { OperationsService } from '@core/services/operations.service';

interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  category: 'Hardware' | 'Software' | 'Consumable' | 'Furniture';
  quantity: number;
  minStock: number;
  unitPrice: number;
  location: string;
  status: 'In Stock' | 'Low Stock' | 'Out of Stock' | 'Damaged';
  lastUpdated: string;
}

@Component({
  selector: 'nk-inventory',
  standalone: true,
  imports: [SharedModule],
  template: `
    <!-- eslint-disable @angular-eslint/template/label-has-associated-control, @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <div class="inventory-container animate-fade-in">
      <header class="page-header">
        <div class="header-main">
          <h1>Inventory Management</h1>
          <p>Operations / IT & Non-IT Assets</p>
        </div>
        <div class="header-actions">
          <button class="btn-secondary" (click)="openTransferModal()">
            <span class="material-icons-outlined">swap_horiz</span>
            New Transfer
          </button>
          <button class="btn-primary" (click)="showAddModal = true">
            <span class="material-icons-outlined">add_box</span>
            Add Item
          </button>
        </div>
      </header>

      <div class="sub-nav-tabs">
        <button [class.active]="currentView === 'Overview'" (click)="currentView = 'Overview'">
          <span class="material-icons-outlined">dashboard</span> Overview
        </button>
        <button [class.active]="currentView === 'Assets'" (click)="currentView = 'Assets'">
          <span class="material-icons-outlined">inventory_2</span> Asset List
        </button>
        <button [class.active]="currentView === 'Transfers'" (click)="currentView = 'Transfers'">
          <span class="material-icons-outlined">local_shipping</span> Transfers
        </button>
        <button [class.active]="currentView === 'Reporting'" (click)="currentView = 'Reporting'">
          <span class="material-icons-outlined">analytics</span> Reporting
        </button>
      </div>

      <div class="main-content">
        <!-- Overview Tab -->
        <div *ngIf="currentView === 'Overview'" class="view-content animate-slide-up">
          <div class="inventory-grid">
            <div class="card stat-card">
              <div class="stat-icon total"><span class="material-icons-outlined">inventory</span></div>
              <div class="stat-info">
                <span class="label">Total Assets</span>
                <span class="value">{{items.length}}</span>
              </div>
            </div>
            <div class="card stat-card">
              <div class="stat-icon value"><span class="material-icons-outlined">payments</span></div>
              <div class="stat-info">
                <span class="label">Total Value</span>
                <span class="value">{{totalValue | currency:'INR'}}</span>
              </div>
            </div>
            <div class="card stat-card">
              <div class="stat-icon low-stock"><span class="material-icons-outlined">warning</span></div>
              <div class="stat-info">
                <span class="label">Low Stock Items</span>
                <span class="value">{{lowStockCount}}</span>
              </div>
            </div>
            <div class="card stat-card">
              <div class="stat-icon locations"><span class="material-icons-outlined">location_on</span></div>
              <div class="stat-info">
                <span class="label">Locations</span>
                <span class="value">12</span>
              </div>
            </div>
          </div>

          <div class="dashboard-row mt-4">
            <div class="card flex-1">
              <div class="card-header">
                <h3>Low Stock Alerts</h3>
              </div>
              <div class="table-responsive">
                <table class="premium-table">
                  <thead>
                    <tr>
                      <th>SKU</th>
                      <th>Item Name</th>
                      <th>Current Qty</th>
                      <th>Min Stock</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr *ngFor="let item of lowStockItems">
                      <td class="sku-cell">{{item.sku}}</td>
                      <td><strong>{{item.name}}</strong></td>
                      <td class="text-danger">{{item.quantity}}</td>
                      <td>{{item.minStock}}</td>
                      <td><button class="btn-link">Restock</button></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
            <div class="card w-350">
              <div class="card-header">
                <h3>Inventory by Category</h3>
              </div>
              <div class="category-list">
                <div class="cat-item" *ngFor="let cat of categories">
                  <span class="cat-name">{{cat.name}}</span>
                  <div class="cat-bar-bg"><div class="cat-bar" [style.width.%]="cat.percent"></div></div>
                  <span class="cat-count">{{cat.count}}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Assets List Tab -->
        <div *ngIf="currentView === 'Assets'" class="view-content animate-slide-up">
          <div class="filter-panel card">
            <div class="filter-grid">
              <div class="filter-group">                <label>Search Inventory</label>
                <div class="input-with-icon">
                  <span class="material-icons-outlined">search</span>
                  <input type="text" [(ngModel)]="searchQuery" placeholder="SKU, Name, Category..." (keyup)="filterItems()">
                </div>
              </div>
              <div class="filter-group">                <label>Category</label>
                <select [(ngModel)]="filterCategory" (change)="filterItems()">
                  <option value="">All Categories</option>
                  <option value="Hardware">Hardware</option>
                  <option value="Software">Software</option>
                  <option value="Consumable">Consumable</option>
                </select>
              </div>
              <div class="filter-group">                <label>Status</label>
                <select [(ngModel)]="filterStatus" (change)="filterItems()">
                  <option value="">All Status</option>
                  <option value="In Stock">In Stock</option>
                  <option value="Low Stock">Low Stock</option>
                  <option value="Damaged">Damaged</option>
                </select>
              </div>
            </div>
          </div>

          <div class="table-card card">
            <div class="card-header">
              <h3>Asset Directory</h3>
              <div class="table-stats">{{filteredItems.length}} items found</div>
            </div>
            <div class="table-responsive">
              <table class="premium-table">
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Item Name</th>
                    <th>Category</th>
                    <th>Quantity</th>
                    <th>Price</th>
                    <th>Location</th>
                    <th>Status</th>
                    <th class="text-center">Action</th>
                  </tr>
                </thead>
                <tbody>
                  <tr *ngFor="let item of filteredItems">
                    <td class="sku-cell">{{item.sku}}</td>
                    <td>
                      <div class="item-cell">
                        <span class="name">{{item.name}}</span>
                        <span class="subtext">Updated {{item.lastUpdated | date:'shortDate'}}</span>
                      </div>
                    </td>
                    <td>{{item.category}}</td>
                    <td>{{item.quantity}}</td>
                    <td>{{item.unitPrice | currency:'INR'}}</td>
                    <td>{{item.location}}</td>
                    <td>
                      <span class="badge" 
                        [class.badge-success]="item.status === 'In Stock'" 
                        [class.badge-warning]="item.status === 'Low Stock'"
                        [class.badge-danger]="item.status === 'Out of Stock' || item.status === 'Damaged'">
                        {{item.status}}
                      </span>
                    </td>
                    <td>
                      <div class="action-btns">
                        <button class="btn-icon" title="Edit"><span class="material-icons-outlined">edit</span></button>
                        <button class="btn-icon" title="History"><span class="material-icons-outlined">history</span></button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- Transfers Tab -->
        <div *ngIf="currentView === 'Transfers'" class="view-content animate-slide-up">
           <div class="card">
             <div class="card-header">
               <h3>Recent Stock Transfers</h3>
             </div>
             <div class="table-responsive">
                <table class="premium-table">
                  <thead>
                    <tr>
                      <th>Ref No</th>
                      <th>Date</th>
                      <th>Source</th>
                      <th>Destination</th>
                      <th>Item</th>
                      <th>Qty</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr *ngFor="let t of transfers">
                      <td class="id-cell">{{t.ref}}</td>
                      <td>{{t.date | date:'mediumDate'}}</td>
                      <td>{{t.source}}</td>
                      <td>{{t.dest}}</td>
                      <td>{{t.item}}</td>
                      <td>{{t.qty}}</td>
                      <td><span class="badge badge-success">Completed</span></td>
                    </tr>
                  </tbody>
                </table>
             </div>
           </div>
        </div>

        <!-- Reporting Tab -->
        <div *ngIf="currentView === 'Reporting'" class="view-content animate-slide-up">
          <div class="reporting-grid">
            <div class="card chart-card">
              <div class="card-header"><h3>Monthly Asset Expenditure</h3></div>
              <div class="chart-placeholder">
                <div class="bar" style="height: 40%"></div>
                <div class="bar" style="height: 60%"></div>
                <div class="bar" style="height: 85%"></div>
                <div class="bar" style="height: 50%"></div>
                <div class="bar" style="height: 75%"></div>
              </div>
            </div>
            <div class="card chart-card">
              <div class="card-header"><h3>Stock Health Index</h3></div>
              <div class="donut-placeholder">
                <div class="inner-circle">88% Healthy</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Add Item Modal -->
      <div class="modal-overlay" *ngIf="showAddModal">
        <div class="modal-container">
          <header class="modal-header">
            <h2>Add New Inventory Item</h2>
            <button class="close-x" (click)="showAddModal = false">&times;</button>
          </header>
          <div class="modal-body">
            <form [formGroup]="itemForm" class="form-grid">              <div class="form-group"><label>SKU</label><input type="text" formControlName="sku" placeholder="INV-001"></div>              <div class="form-group"><label>Item Name</label><input type="text" formControlName="name"></div>
              <div class="form-group">                <label>Category</label>
                <select formControlName="category">
                  <option value="Hardware">Hardware</option>
                  <option value="Software">Software</option>
                  <option value="Consumable">Consumable</option>
                  <option value="Furniture">Furniture</option>
                </select>
              </div>              <div class="form-group"><label>Quantity</label><input type="number" formControlName="quantity"></div>              <div class="form-group"><label>Min Stock Level</label><input type="number" formControlName="minStock"></div>              <div class="form-group"><label>Unit Price</label><input type="number" formControlName="unitPrice"></div>              <div class="form-group"><label>Storage Location</label><input type="text" formControlName="location"></div>
            </form>
          </div>
          <footer class="modal-footer">
            <button class="btn-secondary" (click)="showAddModal = false">Cancel</button>
            <button class="btn-primary" (click)="addItem()">Add to Inventory</button>
          </footer>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host { --primary: #fbbf24; --primary-dark: #d97706; --bg-gray: #f9fafb; --text-main: #1f2937; --text-light: #6b7280; }
    .inventory-container { padding: 30px; background: var(--bg-gray); min-height: 100vh; font-family: 'Outfit', sans-serif; }

    .page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px; }
    .header-main h1 { font-size: 28px; font-weight: 800; color: var(--text-main); margin: 0; }
    .header-main p { color: var(--text-light); margin: 5px 0 0; font-size: 14px; }

    .btn-primary { background: var(--primary); color: #000; border: none; padding: 12px 24px; border-radius: 8px; font-weight: 700; display: flex; align-items: center; gap: 8px; cursor: pointer; transition: 0.3s; box-shadow: 0 4px 6px -1px rgba(251, 191, 36, 0.4); }
    .btn-primary:hover { background: var(--primary-dark); transform: translateY(-2px); }
    .btn-secondary { background: #fff; color: var(--text-main); border: 1px solid #e5e7eb; padding: 10px 20px; border-radius: 8px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 8px; }
    .btn-icon { background: none; border: none; color: var(--text-light); cursor: pointer; padding: 6px; border-radius: 6px; }
    .btn-link { background: none; border: none; color: #3b82f6; font-weight: 600; cursor: pointer; text-decoration: underline; }

    .sub-nav-tabs { display: flex; gap: 10px; margin-bottom: 30px; border-bottom: 2px solid #e5e7eb; }
    .sub-nav-tabs button { background: none; border: none; padding: 12px 20px; font-size: 15px; font-weight: 600; color: var(--text-light); cursor: pointer; position: relative; display: flex; align-items: center; gap: 8px; }
    .sub-nav-tabs button.active { color: #000; }
    .sub-nav-tabs button.active::after { content: ''; position: absolute; bottom: -2px; left: 0; width: 100%; height: 3px; background: var(--primary); border-radius: 3px; }

    .card { background: #fff; border-radius: 12px; border: 1px solid #e5e7eb; box-shadow: 0 1px 3px rgba(0,0,0,0.1); overflow: hidden; }
    .inventory-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; }
    .stat-card { padding: 20px; display: flex; align-items: center; gap: 20px; }
    .stat-icon { width: 48px; height: 48px; border-radius: 12px; display: flex; align-items: center; justify-content: center; }
    .stat-icon .material-icons-outlined { font-size: 28px; }
    .stat-icon.total { background: #dbeafe; color: #1e40af; }
    .stat-icon.value { background: #dcfce7; color: #166534; }
    .stat-icon.low-stock { background: #fee2e2; color: #991b1b; }
    .stat-icon.locations { background: #fef9c3; color: #854d0e; }
    .stat-info .label { display: block; font-size: 13px; color: var(--text-light); }
    .stat-info .value { font-size: 24px; font-weight: 800; color: var(--text-main); }

    .dashboard-row { display: flex; gap: 24px; }
    .flex-1 { flex: 1; }
    .w-350 { width: 350px; }

    .premium-table { width: 100%; border-collapse: collapse; }
    .premium-table th { background: #f9fafb; padding: 16px 24px; text-align: left; font-size: 12px; font-weight: 700; color: var(--text-light); text-transform: uppercase; border-bottom: 1px solid #e5e7eb; }
    .premium-table td { padding: 16px 24px; border-bottom: 1px solid #f3f4f6; font-size: 14px; color: var(--text-main); }
    .premium-table tr:hover { background: #fffcf0; }
    .sku-cell { font-family: 'JetBrains Mono', monospace; font-weight: 600; color: #3b82f6; }
    .text-danger { color: #ef4444; font-weight: 700; }

    .category-list { padding: 20px; }
    .cat-item { margin-bottom: 16px; display: flex; align-items: center; gap: 12px; }
    .cat-name { width: 100px; font-size: 13px; font-weight: 600; }
    .cat-bar-bg { flex: 1; height: 8px; background: #f3f4f6; border-radius: 4px; overflow: hidden; }
    .cat-bar { height: 100%; background: var(--primary); border-radius: 4px; }
    .cat-count { width: 30px; font-size: 12px; font-weight: 700; text-align: right; }

    .filter-panel { padding: 24px; margin-bottom: 24px; }
    .filter-grid { display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 20px; }
    .filter-group { display: flex; flex-direction: column; gap: 8px; }
    .filter-group label { font-size: 12px; font-weight: 700; color: var(--text-light); text-transform: uppercase; }
    .filter-group input, .filter-group select { padding: 10px; border: 1px solid #d1d5db; border-radius: 8px; }
    .input-with-icon { position: relative; }
    .input-with-icon .material-icons-outlined { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--text-light); }
    .input-with-icon input { padding-left: 40px; width: 100%; }

    .badge { padding: 4px 10px; border-radius: 20px; font-size: 11px; font-weight: 700; text-transform: uppercase; }
    .badge-success { background: #dcfce7; color: #166534; }
    .badge-warning { background: #fef9c3; color: #854d0e; }
    .badge-danger { background: #fee2e2; color: #991b1b; }

    .reporting-grid { display: grid; grid-template-columns: 2fr 1fr; gap: 24px; }
    .chart-placeholder { height: 200px; display: flex; align-items: flex-end; justify-content: space-around; padding: 20px; }
    .bar { width: 40px; background: #dbeafe; border-radius: 4px 4px 0 0; transition: 0.3s; }
    .bar:hover { background: #3b82f6; }
    .donut-placeholder { height: 200px; display: flex; align-items: center; justify-content: center; position: relative; }
    .donut-placeholder::before { content: ''; width: 150px; height: 150px; border: 15px solid #dcfce7; border-top-color: #fbbf24; border-radius: 50%; }
    .inner-circle { position: absolute; font-weight: 800; color: #166534; }

    .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 1000; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(4px); }
    .modal-container { background: #fff; width: 90%; max-width: 600px; border-radius: 16px; overflow: hidden; }
    .modal-header { padding: 24px; border-bottom: 1px solid #e5e7eb; display: flex; justify-content: space-between; align-items: center; }
    .close-x { background: none; border: none; font-size: 28px; cursor: pointer; color: var(--text-light); }
    .modal-body { padding: 24px; }
    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
    .form-group { display: flex; flex-direction: column; gap: 8px; }
    .form-group label { font-size: 13px; font-weight: 700; color: var(--text-main); }
    .form-group input, .form-group select { padding: 10px; border: 1px solid #d1d5db; border-radius: 8px; }
    .modal-footer { padding: 20px 24px; border-top: 1px solid #e5e7eb; display: flex; justify-content: flex-end; gap: 12px; }

    .animate-fade-in { animation: fadeIn 0.4s ease-out; }
    .animate-slide-up { animation: slideUp 0.5s ease-out; }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }

    .mt-4 { margin-top: 24px; }
    .text-center { text-align: center; }
  `]
})
export class InventoryComponent implements OnInit {
  currentView: 'Overview' | 'Assets' | 'Transfers' | 'Reporting' = 'Overview';
  searchQuery = '';
  filterCategory = '';
  filterStatus = '';
  showAddModal = false;
  itemForm: FormGroup;

  items: InventoryItem[] = [
    { id: '1', sku: 'LAP-IT-001', name: 'MacBook Pro 16"', category: 'Hardware', quantity: 15, minStock: 5, unitPrice: 180000, location: 'HO / IT Store', status: 'In Stock', lastUpdated: '2026-04-20' },
    { id: '2', sku: 'MON-IT-042', name: 'Dell UltraSharp 27"', category: 'Hardware', quantity: 3, minStock: 10, unitPrice: 45000, location: 'HO / IT Store', status: 'Low Stock', lastUpdated: '2026-05-01' },
    { id: '3', sku: 'SFT-MS-001', name: 'Office 365 License', category: 'Software', quantity: 50, minStock: 10, unitPrice: 8500, location: 'Cloud', status: 'In Stock', lastUpdated: '2026-01-15' },
    { id: '4', sku: 'CHR-OFF-009', name: 'Ergonomic Office Chair', category: 'Furniture', quantity: 0, minStock: 5, unitPrice: 12000, location: 'Warehouse A', status: 'Out of Stock', lastUpdated: '2026-03-10' }
  ];

  filteredItems: InventoryItem[] = [];
  transfers = [
    { ref: 'TR-1001', date: '2026-05-02', source: 'Main Warehouse', dest: 'Site 04', item: 'Laptops', qty: 5 },
    { ref: 'TR-1002', date: '2026-05-04', source: 'HO Store', dest: 'Repair Center', item: 'Monitors', qty: 2 }
  ];

  categories = [
    { name: 'Hardware', count: 42, percent: 65 },
    { name: 'Software', count: 12, percent: 18 },
    { name: 'Consumables', count: 8, percent: 12 },
    { name: 'Furniture', count: 3, percent: 5 }
  ];

  constructor(private fb: FormBuilder, private opsService: OperationsService) {
    this.itemForm = this.fb.group({
      sku: ['', Validators.required],
      name: ['', Validators.required],
      category: ['Hardware', Validators.required],
      quantity: [0, Validators.required],
      minStock: [5, Validators.required],
      unitPrice: [0, Validators.required],
      location: ['', Validators.required]
    });
  }

  ngOnInit() {
    this.loadInventory();
  }

  loadInventory() {
    this.opsService.getInventory({ 
      category: this.filterCategory, 
      status: this.filterStatus,
      search: this.searchQuery 
    }).subscribe(res => {
      this.items = res.inventory || [];
      this.filterItems();
    });
  }

  get totalValue(): number {
    return this.items.reduce((acc, item) => acc + (item.quantity * item.unitPrice), 0);
  }

  get lowStockCount(): number {
    return this.items.filter(i => i.quantity <= i.minStock && i.quantity > 0).length;
  }

  get lowStockItems(): InventoryItem[] {
    return this.items.filter(i => i.quantity <= i.minStock);
  }

  filterItems() {
    const query = this.searchQuery.toLowerCase();
    this.filteredItems = this.items.filter(i => 
      (i.name.toLowerCase().includes(query) || i.sku.toLowerCase().includes(query)) &&
      (!this.filterCategory || i.category === this.filterCategory) &&
      (!this.filterStatus || i.status === this.filterStatus)
    );
  }

  addItem() {
    if (this.itemForm.valid) {
      this.opsService.addInventoryItem(this.itemForm.value).subscribe(() => {
        this.loadInventory();
        this.showAddModal = false;
        this.itemForm.reset({ category: 'Hardware', quantity: 0, minStock: 5 });
      });
    }
  }

  openTransferModal() {
    alert('Opening Stock Transfer Workflow...');
  }
}
