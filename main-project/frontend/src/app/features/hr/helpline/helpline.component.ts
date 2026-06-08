import { Component, OnInit, OnDestroy, HostListener } from '@angular/core';
import { Subject, debounceTime, distinctUntilChanged, takeUntil } from 'rxjs';
import { ApiService } from '@core/services/api.service';
import { AuthService } from '@core/services/auth.service';
import { NotificationService } from '@core/services/notification.service';
import { SharedModule } from '@shared/shared.module';

// ─────────────────────────── Interfaces ────────────────────────────────────

export interface Ticket {
  _id: string;
  ticketNumber: string;
  employeeId: { _id: string; name: string; empCode: string };
  category: string;
  subject: string;
  description: string;
  priority: string;
  status: string;
  resolutionNotes?: string;
  createdAt: string;
  updatedAt?: string;
}

interface TicketStats {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
}

// ───────────────────────────── Component ───────────────────────────────────

@Component({
  selector: 'nk-helpline',
  standalone: true,
  imports: [SharedModule],
  template: `
    <!-- eslint-disable @angular-eslint/template/label-has-associated-control, @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <div class="hl-root" [class.dark]="darkMode">
      <!-- Skip to main content for accessibility -->
      <a href="#hl-main-content" class="skip-link">Skip to main content</a>

      <!-- ── Header ── -->
      <header class="hl-header animate-slide-up" role="banner">
        <div class="hl-header__left">
          <div class="hl-header__icon-wrap">
            <span class="material-icons-outlined hl-header__icon" aria-hidden="true">support_agent</span>
          </div>
          <div>
            <h1 class="hl-header__title">
              {{ isHR ? 'Employee Helpline Queries' : 'HR Help Request Portal' }}
            </h1>
            <p class="hl-header__sub">
              {{ isHR
                ? 'Track, prioritise, and resolve employee queries &amp; grievances'
                : 'Submit and monitor your help requests — we respond within 24 h' }}
            </p>
          </div>
        </div>
        <div class="hl-header__right">
          <button
            id="hl-dark-toggle"
            class="btn-icon"
            (click)="toggleDark()"
            [attr.aria-label]="darkMode ? 'Switch to light mode' : 'Switch to dark mode'"
            title="{{ darkMode ? 'Light mode' : 'Dark mode' }}">
            <span class="material-icons-outlined">{{ darkMode ? 'light_mode' : 'dark_mode' }}</span>
          </button>
          <button
            *ngIf="!isHR"
            id="hl-new-ticket-btn"
            class="btn-primary"
            (click)="openNewTicket()"
            aria-haspopup="dialog">
            <span class="material-icons-outlined" aria-hidden="true">add_comment</span>
            New Request
          </button>
        </div>
      </header>

      <!-- ── Stat Cards (HR only) ── -->
      <section
        *ngIf="isHR && !loading"
        class="hl-stats animate-slide-up"
        aria-label="Ticket statistics">
        <article class="stat-card stat-card--total">
          <span class="stat-card__icon material-icons-outlined" aria-hidden="true">confirmation_number</span>
          <div>
            <p class="stat-card__value">{{ stats.total }}</p>
            <p class="stat-card__label">Total Tickets</p>
          </div>
        </article>
        <article class="stat-card stat-card--open">
          <span class="stat-card__icon material-icons-outlined" aria-hidden="true">inbox</span>
          <div>
            <p class="stat-card__value">{{ stats.open }}</p>
            <p class="stat-card__label">Open</p>
          </div>
        </article>
        <article class="stat-card stat-card--progress">
          <span class="stat-card__icon material-icons-outlined" aria-hidden="true">pending_actions</span>
          <div>
            <p class="stat-card__value">{{ stats.inProgress }}</p>
            <p class="stat-card__label">In Progress</p>
          </div>
        </article>
        <article class="stat-card stat-card--resolved">
          <span class="stat-card__icon material-icons-outlined" aria-hidden="true">task_alt</span>
          <div>
            <p class="stat-card__value">{{ stats.resolved }}</p>
            <p class="stat-card__label">Resolved</p>
          </div>
        </article>
      </section>

      <!-- ── Skeleton Stats ── -->
      <section *ngIf="isHR && loading" class="hl-stats" aria-busy="true" aria-label="Loading statistics">
        <div class="stat-card skeleton" *ngFor="let i of [0,1,2,3]">
          <div class="skel-circle"></div>
          <div class="skel-lines"><div class="skel-line"></div><div class="skel-line skel-line--sm"></div></div>
        </div>
      </section>

      <!-- ── Filter Panel ── -->
      <div class="hl-filter-panel card animate-slide-up" role="search" aria-label="Filter tickets">
        <div class="hl-filter-grid">
          <div class="filter-group">
            <label for="hl-search" class="filter-label">Search</label>
            <div class="input-with-icon">
              <span class="material-icons-outlined input-icon" aria-hidden="true">search</span>
              <input
                id="hl-search"
                type="search"
                [(ngModel)]="searchQuery"
                (input)="onSearchInput()"
                placeholder="Ticket ID, subject, employee…"
                autocomplete="off"
                aria-label="Search tickets" />
            </div>
          </div>
          <div class="filter-group" *ngIf="isHR">
            <label for="hl-cat-filter" class="filter-label">Category</label>
            <select id="hl-cat-filter" [(ngModel)]="filterCategory" (change)="applyFilters()" aria-label="Filter by category">
              <option value="">All Categories</option>
              <option value="payroll">Payroll / Salary</option>
              <option value="hr">HR Policies / Joining</option>
              <option value="attendance">Attendance / Shifts</option>
              <option value="it_support">IT Support</option>
              <option value="general">General</option>
              <option value="grievance">Grievance</option>
            </select>
          </div>
          <div class="filter-group">
            <label for="hl-status-filter" class="filter-label">Status</label>
            <select id="hl-status-filter" [(ngModel)]="filterStatus" (change)="applyFilters()" aria-label="Filter by status">
              <option value="">All Statuses</option>
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
              <option value="on_hold">On Hold</option>
            </select>
          </div>
          <div class="filter-group filter-group--actions">
            <button class="btn-ghost" (click)="clearFilters()" aria-label="Clear all filters">
              <span class="material-icons-outlined" aria-hidden="true">filter_list_off</span>
              Clear
            </button>
            <button class="btn-ghost" (click)="loadTickets()" aria-label="Refresh ticket list">
              <span class="material-icons-outlined" aria-hidden="true">refresh</span>
              Refresh
            </button>
          </div>
        </div>
      </div>

      <!-- ── Ticket Table ── -->
      <main id="hl-main-content" class="hl-table-wrap card animate-slide-up">
        <div class="hl-table-header">
          <h2 class="hl-table-title">
            <span class="material-icons-outlined" aria-hidden="true">{{ isHR ? 'manage_search' : 'history' }}</span>
            {{ isHR ? 'Pending &amp; Historical Queries' : 'Your Ticket History' }}
          </h2>
          <span class="badge-count" aria-live="polite" aria-label="{{ filteredTickets.length }} tickets shown">
            {{ filteredTickets.length }} <span>{{ filteredTickets.length === 1 ? 'ticket' : 'tickets' }}</span>
          </span>
        </div>

        <!-- Loading Skeleton Rows -->
        <div *ngIf="loading" class="skel-table" aria-busy="true">
          <div class="skel-row" *ngFor="let i of [0,1,2,3,4]">
            <div class="skel-cell skel-line"></div>
            <div class="skel-cell skel-line"></div>
            <div class="skel-cell skel-line"></div>
            <div class="skel-cell skel-line skel-line--sm"></div>
          </div>
        </div>

        <!-- Empty State -->
        <div *ngIf="!loading && filteredTickets.length === 0" class="hl-empty" role="status">
          <span class="material-icons-outlined hl-empty__icon" aria-hidden="true">inbox</span>
          <p class="hl-empty__title">No tickets found</p>
          <p class="hl-empty__sub">
            {{ searchQuery || filterCategory || filterStatus
              ? 'Try adjusting your filters or search term.'
              : (isHR ? 'No employee queries have been raised yet.' : 'You haven't submitted any help requests yet.') }}
          </p>
          <button *ngIf="!isHR" class="btn-primary" (click)="openNewTicket()">
            <span class="material-icons-outlined" aria-hidden="true">add_comment</span>
            Raise Your First Request
          </button>
        </div>

        <!-- Ticket Table -->
        <div *ngIf="!loading && filteredTickets.length > 0" class="table-responsive">
          <table class="premium-table" role="grid" aria-label="Helpdesk tickets">
            <thead>
              <tr>
                <th scope="col">Ticket #</th>
                <th scope="col" *ngIf="isHR">Employee</th>
                <th scope="col">Category</th>
                <th scope="col">Subject</th>
                <th scope="col">Date</th>
                <th scope="col">Priority</th>
                <th scope="col">Status</th>
                <th scope="col" class="text-center">Action</th>
              </tr>
            </thead>
            <tbody>
              <tr
                *ngFor="let t of pagedTickets; trackBy: trackById"
                class="ticket-row"
                [class.ticket-row--resolved]="t.status === 'resolved' || t.status === 'closed'"
                [attr.aria-label]="'Ticket ' + t.ticketNumber + ', ' + t.subject">
                <td class="td-ticket-num">
                  <span class="ticket-num">#{{ t.ticketNumber }}</span>
                </td>
                <td *ngIf="isHR">
                  <div class="user-info">
                    <span class="user-name">{{ $any(t.employeeId)?.name || 'Unknown' }}</span>
                    <span class="user-code">{{ $any(t.employeeId)?.empCode || 'N/A' }}</span>
                  </div>
                </td>
                <td>
                  <span class="category-tag" [attr.data-cat]="t.category">{{ getCategoryLabel(t.category) }}</span>
                </td>
                <td class="subject-cell">
                  <p class="subj-text">{{ t.subject }}</p>
                  <p class="subj-desc">{{ t.description | slice:0:60 }}{{ t.description.length > 60 ? '…' : '' }}</p>
                </td>
                <td class="td-date">{{ t.createdAt | date:'dd MMM y' }}</td>
                <td>
                  <span class="priority-badge priority-badge--{{ t.priority }}" [attr.aria-label]="'Priority: ' + t.priority">
                    <span class="priority-dot" aria-hidden="true"></span>
                    {{ t.priority | titlecase }}
                  </span>
                </td>
                <td>
                  <span class="status-pill status-pill--{{ t.status }}" [attr.aria-label]="'Status: ' + t.status.replace('_',' ')">
                    {{ getStatusLabel(t.status) }}
                  </span>
                </td>
                <td class="text-center">
                  <button
                    class="btn-action"
                    (click)="viewTicketDetails(t)"
                    [attr.aria-label]="(isHR ? 'Resolve ticket ' : 'View ticket ') + t.ticketNumber"
                    [attr.aria-haspopup]="'dialog'">
                    <span class="material-icons-outlined" aria-hidden="true">{{ isHR ? 'rate_review' : 'visibility' }}</span>
                    {{ isHR ? 'Resolve' : 'View' }}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Pagination -->
        <div *ngIf="!loading && totalPages > 1" class="hl-pagination" role="navigation" aria-label="Ticket pagination">
          <button class="pg-btn" [disabled]="currentPage === 1" (click)="goToPage(currentPage - 1)" aria-label="Previous page">
            <span class="material-icons-outlined" aria-hidden="true">chevron_left</span>
          </button>
          <button
            *ngFor="let p of pageNumbers"
            class="pg-btn"
            [class.pg-btn--active]="p === currentPage"
            [attr.aria-current]="p === currentPage ? 'page' : null"
            (click)="goToPage(p)">
            {{ p }}
          </button>
          <button class="pg-btn" [disabled]="currentPage === totalPages" (click)="goToPage(currentPage + 1)" aria-label="Next page">
            <span class="material-icons-outlined" aria-hidden="true">chevron_right</span>
          </button>
          <span class="pg-info">Page {{ currentPage }} of {{ totalPages }}</span>
        </div>
      </main>

      <!-- ═══════════════ VIEW / RESOLVE MODAL ═══════════════ -->
      <div
        *ngIf="selectedTicket"
        class="modal-overlay"
        role="dialog"
        [attr.aria-label]="'Ticket ' + selectedTicket.ticketNumber"
        aria-modal="true"
        (click)="closeDetailModal()"
        (keydown.escape)="closeDetailModal()">        <div
          class="modal-box modal-box--wide animate-modal-in"
          (click)="$event.stopPropagation()"
          tabindex="-1">

          <!-- Modal Header -->
          <header class="modal-head">
            <div class="modal-head__info">
              <div class="modal-head__badge">
                <span class="material-icons-outlined" aria-hidden="true">confirmation_number</span>
              </div>
              <div>
                <h2 class="modal-head__title">#{{ selectedTicket.ticketNumber }}</h2>
                <p class="modal-head__sub">Raised {{ selectedTicket.createdAt | date:'d MMM y, h:mm a' }}</p>
              </div>
            </div>
            <button
              class="btn-icon btn-icon--close"
              (click)="closeDetailModal()"
              aria-label="Close ticket details">
              <span class="material-icons-outlined" aria-hidden="true">close</span>
            </button>
          </header>

          <!-- Status Ribbon -->
          <div class="status-ribbon status-ribbon--{{ selectedTicket.status }}">
            <span class="material-icons-outlined" aria-hidden="true">{{ getStatusIcon(selectedTicket.status) }}</span>
            {{ getStatusLabel(selectedTicket.status) }}
          </div>

          <!-- Modal Body -->
          <div class="modal-body">
            <dl class="detail-grid">
              <div class="detail-item full-span" *ngIf="isHR">
                <dt>Employee</dt>
                <dd>
                  <span class="user-name">{{ $any(selectedTicket.employeeId)?.name || 'N/A' }}</span>
                  <span class="user-code ml-8">Code: {{ $any(selectedTicket.employeeId)?.empCode || 'N/A' }}</span>
                </dd>
              </div>
              <div class="detail-item">
                <dt>Category</dt>
                <dd>{{ getCategoryLabel(selectedTicket.category) }}</dd>
              </div>
              <div class="detail-item">
                <dt>Priority</dt>
                <dd>
                  <span class="priority-badge priority-badge--{{ selectedTicket.priority }}">
                    <span class="priority-dot" aria-hidden="true"></span>
                    {{ selectedTicket.priority | titlecase }}
                  </span>
                </dd>
              </div>
              <div class="detail-item full-span">
                <dt>Subject</dt>
                <dd class="detail-subject">{{ selectedTicket.subject }}</dd>
              </div>
              <div class="detail-item full-span">
                <dt>Description</dt>
                <dd><div class="desc-box">{{ selectedTicket.description }}</div></dd>
              </div>
              <div class="detail-item full-span" *ngIf="selectedTicket.resolutionNotes">
                <dt>Resolution Notes</dt>
                <dd><div class="resolution-box">{{ selectedTicket.resolutionNotes }}</div></dd>
              </div>
            </dl>

            <!-- HR Resolution Form -->
            <div
              *ngIf="isHR && selectedTicket.status !== 'resolved' && selectedTicket.status !== 'closed'"
              class="resolution-form card--inner">
              <h3 class="resolution-form__title">
                <span class="material-icons-outlined" aria-hidden="true">edit_note</span>
                Update Resolution &amp; Status
              </h3>
              <div class="form-grid-2">
                <div class="form-group">
                  <label for="hl-update-status">Update Status</label>
                  <select id="hl-update-status" [(ngModel)]="updateStatusVal">
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                    <option value="on_hold">On Hold</option>
                  </select>
                </div>
                <div class="form-group full-span">
                  <label for="hl-update-notes">Resolution Notes / Comments</label>
                  <textarea
                    id="hl-update-notes"
                    [(ngModel)]="updateNotesVal"
                    rows="4"
                    placeholder="Describe how this was resolved or next steps…"
                    maxlength="1000"></textarea>
                  <span class="char-count">{{ updateNotesVal.length }} / 1000</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Modal Footer -->
          <footer class="modal-foot">
            <button class="btn-ghost" (click)="closeDetailModal()">
              <span class="material-icons-outlined" aria-hidden="true">close</span>
              Close
            </button>
            <button
              *ngIf="isHR && selectedTicket.status !== 'resolved' && selectedTicket.status !== 'closed'"
              class="btn-primary"
              [disabled]="saving"
              (click)="saveTicketResolution()">
              <span class="material-icons-outlined" aria-hidden="true">{{ saving ? 'hourglass_empty' : 'save' }}</span>
              {{ saving ? 'Saving…' : 'Update Ticket' }}
            </button>
          </footer>
        </div>
      </div>

      <!-- ═══════════════ NEW TICKET MODAL ═══════════════ -->
      <div
        *ngIf="showNewTicketModal"
        class="modal-overlay"
        role="dialog"
        aria-label="Raise a new help request"
        aria-modal="true"
        (click)="showNewTicketModal = false"
        (keydown.escape)="showNewTicketModal = false">        <div
          class="modal-box animate-modal-in"
          (click)="$event.stopPropagation()"
          tabindex="-1">

          <header class="modal-head">
            <div class="modal-head__info">
              <div class="modal-head__badge modal-head__badge--new">
                <span class="material-icons-outlined" aria-hidden="true">add_comment</span>
              </div>
              <div>
                <h2 class="modal-head__title">Raise New Help Request</h2>
                <p class="modal-head__sub">The HR/Support team will respond within 24 hours</p>
              </div>
            </div>
            <button class="btn-icon btn-icon--close" (click)="showNewTicketModal = false" aria-label="Close">
              <span class="material-icons-outlined" aria-hidden="true">close</span>
            </button>
          </header>

          <div class="modal-body">
            <div class="form-grid-2">
              <div class="form-group">
                <label for="hl-nt-category">Category <span class="required" aria-hidden="true">*</span></label>
                <select id="hl-nt-category" [(ngModel)]="newTicket.category" required>
                  <option value="payroll">Payroll / Salary</option>
                  <option value="hr">HR Policies / Onboarding</option>
                  <option value="attendance">Attendance / Location Check‑in</option>
                  <option value="it_support">IT Support / Asset Issue</option>
                  <option value="general">General Queries</option>
                  <option value="grievance">Grievance</option>
                </select>
              </div>
              <div class="form-group">
                <label for="hl-nt-priority">Priority <span class="required" aria-hidden="true">*</span></label>
                <select id="hl-nt-priority" [(ngModel)]="newTicket.priority" required>
                  <option value="low">🟢 Low</option>
                  <option value="medium">🔵 Medium</option>
                  <option value="high">🟠 High</option>
                  <option value="critical">🔴 Critical</option>
                </select>
              </div>
              <div class="form-group full-span">
                <label for="hl-nt-subject">Subject <span class="required" aria-hidden="true">*</span></label>
                <input
                  id="hl-nt-subject"
                  type="text"
                  [(ngModel)]="newTicket.subject"
                  placeholder="Brief summary of the issue…"
                  maxlength="150"
                  required
                  [class.input-error]="submitted && !newTicket.subject.trim()" />
                <span class="char-count">{{ newTicket.subject.length }} / 150</span>
              </div>
              <div class="form-group full-span">
                <label for="hl-nt-desc">Description <span class="required" aria-hidden="true">*</span></label>
                <textarea
                  id="hl-nt-desc"
                  [(ngModel)]="newTicket.description"
                  rows="5"
                  placeholder="Provide complete details about your query or request…"
                  maxlength="2000"
                  required
                  [class.input-error]="submitted && !newTicket.description.trim()"></textarea>
                <span class="char-count">{{ newTicket.description.length }} / 2000</span>
              </div>
              <div class="form-error full-span" *ngIf="submitted && (!newTicket.subject.trim() || !newTicket.description.trim())" role="alert">
                <span class="material-icons-outlined" aria-hidden="true">error_outline</span>
                Please fill in all required fields (Subject &amp; Description).
              </div>
            </div>
          </div>

          <footer class="modal-foot">
            <button class="btn-ghost" (click)="showNewTicketModal = false; submitted = false">
              <span class="material-icons-outlined" aria-hidden="true">close</span>
              Cancel
            </button>
            <button class="btn-primary" [disabled]="submitting" (click)="submitNewTicket()">
              <span class="material-icons-outlined" aria-hidden="true">{{ submitting ? 'hourglass_empty' : 'send' }}</span>
              {{ submitting ? 'Submitting…' : 'Submit Ticket' }}
            </button>
          </footer>
        </div>
      </div>
    </div>
  `,
  styles: [`
    /* ═══════════════════ Design Tokens ═══════════════════ */
    :host {
      --hl-primary: #2D2580;
      --hl-primary-mid: #534AB7;
      --hl-accent: #0F6E56;
      --hl-bg: #F7F8FC;
      --hl-surface: #FFFFFF;
      --hl-surface2: #F0F2F8;
      --hl-border: #E2E6F0;
      --hl-text: #1A1D2E;
      --hl-text2: #4A4F6A;
      --hl-text3: #8A90A8;
      --hl-shadow: 0 2px 12px rgba(45,37,128,0.08);
      --hl-shadow-lg: 0 8px 32px rgba(45,37,128,0.14);
      --hl-radius: 14px;
      --hl-radius-sm: 8px;
      --hl-radius-lg: 20px;
      display: block;
    }

    /* Dark mode overrides */
    .hl-root.dark {
      --hl-bg: #0F1117;
      --hl-surface: #1A1D2E;
      --hl-surface2: #242740;
      --hl-border: #2E3354;
      --hl-text: #E8EAFC;
      --hl-text2: #9BA3C8;
      --hl-text3: #5D6590;
    }

    /* ═══════════════════ Root Layout ═══════════════════ */
    .hl-root {
      min-height: 100vh;
      background: var(--hl-bg);
      color: var(--hl-text);
      font-family: 'Outfit', -apple-system, system-ui, sans-serif;
      padding: 24px;
      transition: background 0.3s, color 0.3s;
    }
    @media (max-width: 768px) { .hl-root { padding: 12px; } }

    /* ═══════════════════ Skip Link ═══════════════════ */
    .skip-link {
      position: absolute;
      top: -48px;
      left: 16px;
      background: var(--hl-primary);
      color: #fff;
      padding: 8px 16px;
      border-radius: 0 0 8px 8px;
      font-weight: 700;
      z-index: 9999;
      transition: top 0.2s;
      text-decoration: none;
    }
    .skip-link:focus { top: 0; }

    /* ═══════════════════ Header ═══════════════════ */
    .hl-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      margin-bottom: 24px;
      flex-wrap: wrap;
    }
    .hl-header__left { display: flex; align-items: center; gap: 16px; }
    .hl-header__right { display: flex; align-items: center; gap: 10px; }

    .hl-header__icon-wrap {
      width: 52px;
      height: 52px;
      background: linear-gradient(135deg, #2D2580, #534AB7);
      border-radius: 14px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      box-shadow: 0 4px 16px rgba(45,37,128,0.3);
    }
    .hl-header__icon { color: #fff; font-size: 26px !important; }
    .hl-header__title {
      font-size: 24px;
      font-weight: 800;
      color: var(--hl-text);
      margin: 0;
      line-height: 1.2;
    }
    .hl-header__sub {
      font-size: 13px;
      color: var(--hl-text2);
      margin: 3px 0 0;
    }
    @media (max-width: 600px) {
      .hl-header__title { font-size: 18px; }
    }

    /* ═══════════════════ Buttons ═══════════════════ */
    .btn-primary {
      background: linear-gradient(135deg, #2D2580, #534AB7);
      color: #fff;
      border: none;
      padding: 10px 20px;
      border-radius: 10px;
      font-weight: 700;
      font-size: 14px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      transition: 0.2s;
      box-shadow: 0 2px 8px rgba(45,37,128,0.3);
      font-family: inherit;
    }
    .btn-primary:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 4px 16px rgba(45,37,128,0.4); }
    .btn-primary:active:not(:disabled) { transform: translateY(0); }
    .btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }

    .btn-ghost {
      background: transparent;
      color: var(--hl-text2);
      border: 1.5px solid var(--hl-border);
      padding: 8px 16px;
      border-radius: 10px;
      font-weight: 600;
      font-size: 14px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: 0.2s;
      font-family: inherit;
    }
    .btn-ghost:hover { background: var(--hl-surface2); border-color: var(--hl-primary); color: var(--hl-primary); }

    .btn-icon {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      border: 1.5px solid var(--hl-border);
      background: var(--hl-surface);
      color: var(--hl-text2);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transition: 0.2s;
    }
    .btn-icon:hover { background: var(--hl-surface2); color: var(--hl-primary); border-color: var(--hl-primary); }
    .btn-icon--close { border: none; background: transparent; width: 36px; height: 36px; border-radius: 8px; }
    .btn-icon--close:hover { background: var(--hl-surface2); }

    .btn-action {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      background: var(--hl-surface2);
      border: 1px solid var(--hl-border);
      color: var(--hl-text2);
      padding: 6px 12px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      transition: 0.2s;
      font-family: inherit;
    }
    .btn-action:hover { background: rgba(45,37,128,0.08); border-color: var(--hl-primary); color: var(--hl-primary); }

    /* ═══════════════════ Cards ═══════════════════ */
    .card {
      background: var(--hl-surface);
      border-radius: var(--hl-radius);
      border: 1px solid var(--hl-border);
      box-shadow: var(--hl-shadow);
      transition: background 0.3s, border-color 0.3s;
    }
    .card--inner {
      background: var(--hl-surface2);
      border: 1px solid var(--hl-border);
      border-radius: var(--hl-radius-sm);
      padding: 20px;
      margin-top: 20px;
    }

    /* ═══════════════════ Stat Cards ═══════════════════ */
    .hl-stats {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 16px;
      margin-bottom: 20px;
    }
    @media (max-width: 900px) { .hl-stats { grid-template-columns: 1fr 1fr; } }
    @media (max-width: 500px) { .hl-stats { grid-template-columns: 1fr; } }

    .stat-card {
      background: var(--hl-surface);
      border: 1px solid var(--hl-border);
      border-radius: var(--hl-radius);
      padding: 18px 20px;
      display: flex;
      align-items: center;
      gap: 16px;
      box-shadow: var(--hl-shadow);
      transition: transform 0.2s, box-shadow 0.2s;
    }
    .stat-card:hover { transform: translateY(-2px); box-shadow: var(--hl-shadow-lg); }
    .stat-card__icon {
      width: 44px; height: 44px;
      border-radius: 12px;
      display: flex; align-items: center; justify-content: center;
      font-size: 22px !important;
      flex-shrink: 0;
    }
    .stat-card__value { font-size: 28px; font-weight: 800; margin: 0; color: var(--hl-text); line-height: 1; }
    .stat-card__label { font-size: 12px; font-weight: 600; color: var(--hl-text2); margin: 4px 0 0; text-transform: uppercase; letter-spacing: 0.5px; }

    .stat-card--total .stat-card__icon { background: rgba(45,37,128,0.1); color: #2D2580; }
    .stat-card--open .stat-card__icon { background: rgba(220,38,38,0.1); color: #dc2626; }
    .stat-card--progress .stat-card__icon { background: rgba(37,99,235,0.1); color: #2563eb; }
    .stat-card--resolved .stat-card__icon { background: rgba(5,150,105,0.1); color: #059669; }

    /* Skeleton */
    .skeleton { gap: 12px; }
    .skel-circle { width: 44px; height: 44px; border-radius: 12px; background: var(--hl-border); flex-shrink: 0; animation: shimmer 1.4s infinite; }
    .skel-lines { flex: 1; display: flex; flex-direction: column; gap: 8px; }
    .skel-line { height: 14px; border-radius: 6px; background: var(--hl-border); animation: shimmer 1.4s infinite; }
    .skel-line--sm { width: 60%; }
    @keyframes shimmer {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.4; }
    }
    .skel-table { padding: 8px 0; }
    .skel-row { display: flex; gap: 16px; padding: 14px 20px; border-bottom: 1px solid var(--hl-border); }
    .skel-cell { flex: 1; height: 14px; border-radius: 6px; background: var(--hl-border); animation: shimmer 1.4s infinite; }

    /* ═══════════════════ Filter Panel ═══════════════════ */
    .hl-filter-panel {
      padding: 18px 20px;
      margin-bottom: 16px;
    }
    .hl-filter-grid {
      display: grid;
      grid-template-columns: 2fr 1fr 1fr auto;
      gap: 16px;
      align-items: flex-end;
    }
    @media (max-width: 900px) { .hl-filter-grid { grid-template-columns: 1fr 1fr; } }
    @media (max-width: 600px) { .hl-filter-grid { grid-template-columns: 1fr; } }

    .filter-group { display: flex; flex-direction: column; gap: 6px; }
    .filter-group--actions { flex-direction: row; align-items: flex-end; gap: 8px; }
    .filter-label {
      font-size: 11px;
      font-weight: 700;
      color: var(--hl-text2);
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .filter-group input, .filter-group select {
      width: 100%;
      padding: 10px 12px;
      border: 1.5px solid var(--hl-border);
      border-radius: var(--hl-radius-sm);
      background: var(--hl-surface);
      color: var(--hl-text);
      font-size: 14px;
      font-family: inherit;
      transition: 0.2s;
      box-sizing: border-box;
    }
    .filter-group input:focus, .filter-group select:focus {
      outline: none;
      border-color: var(--hl-primary);
      box-shadow: 0 0 0 3px rgba(45,37,128,0.1);
    }
    .input-with-icon { position: relative; }
    .input-icon {
      position: absolute;
      left: 10px;
      top: 50%;
      transform: translateY(-50%);
      color: var(--hl-text3);
      font-size: 18px !important;
      pointer-events: none;
    }
    .input-with-icon input { padding-left: 36px; }

    /* ═══════════════════ Table Wrap ═══════════════════ */
    .hl-table-wrap { overflow: hidden; }
    .hl-table-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px 20px;
      border-bottom: 1px solid var(--hl-border);
      gap: 12px;
    }
    .hl-table-title {
      margin: 0;
      font-size: 15px;
      font-weight: 700;
      color: var(--hl-text);
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .badge-count {
      background: rgba(45,37,128,0.1);
      color: var(--hl-primary);
      padding: 4px 10px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 700;
      white-space: nowrap;
    }
    .hl-root.dark .badge-count { background: rgba(83,74,183,0.2); color: #a5a0f5; }

    .table-responsive { overflow-x: auto; }
    .premium-table {
      width: 100%;
      border-collapse: collapse;
      min-width: 700px;
    }
    .premium-table th {
      background: var(--hl-surface2);
      padding: 11px 16px;
      text-align: left;
      font-size: 11px;
      font-weight: 700;
      color: var(--hl-text2);
      text-transform: uppercase;
      letter-spacing: 0.5px;
      border-bottom: 1px solid var(--hl-border);
      white-space: nowrap;
    }
    .premium-table td {
      padding: 13px 16px;
      border-bottom: 1px solid var(--hl-border);
      font-size: 14px;
      color: var(--hl-text);
      vertical-align: middle;
    }
    .ticket-row { transition: background 0.15s; }
    .ticket-row:hover { background: rgba(45,37,128,0.04); }
    .ticket-row--resolved td { opacity: 0.65; }

    .ticket-num {
      font-weight: 800;
      color: var(--hl-primary);
      font-family: 'JetBrains Mono', monospace;
      font-size: 13px;
    }
    .user-name { font-weight: 700; color: var(--hl-text); display: block; }
    .user-code { font-size: 11px; color: var(--hl-text3); }
    .ml-8 { margin-left: 8px; }

    .category-tag {
      background: var(--hl-surface2);
      color: var(--hl-text2);
      padding: 3px 10px;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 600;
      white-space: nowrap;
      border: 1px solid var(--hl-border);
    }
    .subject-cell { max-width: 260px; }
    .subj-text { font-weight: 600; margin: 0 0 2px; color: var(--hl-text); }
    .subj-desc { font-size: 12px; color: var(--hl-text3); margin: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .td-date { white-space: nowrap; font-size: 13px; color: var(--hl-text2); }
    .text-center { text-align: center; }

    /* Priority Badges */
    .priority-badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 11px;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: 6px;
      white-space: nowrap;
    }
    .priority-dot { width: 7px; height: 7px; border-radius: 50%; display: inline-block; flex-shrink: 0; }
    .priority-badge--low { background: #f1f5f9; color: #64748b; }
    .priority-badge--low .priority-dot { background: #94a3b8; }
    .priority-badge--medium { background: #eff6ff; color: #2563eb; }
    .priority-badge--medium .priority-dot { background: #2563eb; }
    .priority-badge--high { background: #fffbeb; color: #d97706; }
    .priority-badge--high .priority-dot { background: #d97706; }
    .priority-badge--critical { background: #fef2f2; color: #dc2626; }
    .priority-badge--critical .priority-dot { background: #dc2626; }

    /* Status Pills */
    .status-pill {
      display: inline-block;
      font-size: 11px;
      font-weight: 700;
      padding: 3px 10px;
      border-radius: 20px;
      white-space: nowrap;
      letter-spacing: 0.3px;
    }
    .status-pill--open { background: #fef2f2; color: #dc2626; }
    .status-pill--in_progress { background: #eff6ff; color: #2563eb; }
    .status-pill--resolved { background: #ecfdf5; color: #059669; }
    .status-pill--closed { background: #f1f5f9; color: #64748b; }
    .status-pill--on_hold { background: #fffbeb; color: #d97706; }

    /* ═══════════════════ Empty State ═══════════════════ */
    .hl-empty {
      padding: 60px 20px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
    }
    .hl-empty__icon {
      font-size: 56px !important;
      color: var(--hl-text3);
      margin-bottom: 8px;
      opacity: 0.6;
    }
    .hl-empty__title { font-size: 18px; font-weight: 700; color: var(--hl-text); margin: 0; }
    .hl-empty__sub { font-size: 14px; color: var(--hl-text2); margin: 0 0 16px; max-width: 360px; }

    /* ═══════════════════ Pagination ═══════════════════ */
    .hl-pagination {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
      padding: 14px;
      border-top: 1px solid var(--hl-border);
    }
    .pg-btn {
      min-width: 34px;
      height: 34px;
      border: 1.5px solid var(--hl-border);
      border-radius: 8px;
      background: var(--hl-surface);
      color: var(--hl-text2);
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transition: 0.15s;
      font-family: inherit;
    }
    .pg-btn:hover:not(:disabled) { background: var(--hl-surface2); border-color: var(--hl-primary); color: var(--hl-primary); }
    .pg-btn:disabled { opacity: 0.4; cursor: default; }
    .pg-btn--active { background: var(--hl-primary) !important; color: #fff !important; border-color: var(--hl-primary) !important; }
    .pg-info { font-size: 12px; color: var(--hl-text2); margin-left: 8px; }

    /* ═══════════════════ Modal ═══════════════════ */
    .modal-overlay {
      position: fixed;
      inset: 0;
      background: rgba(10, 12, 30, 0.65);
      z-index: 1000;
      display: flex;
      align-items: center;
      justify-content: center;
      backdrop-filter: blur(6px);
      padding: 20px;
    }
    .modal-box {
      background: var(--hl-surface);
      width: 100%;
      max-width: 640px;
      border-radius: var(--hl-radius-lg);
      overflow: hidden;
      display: flex;
      flex-direction: column;
      box-shadow: 0 24px 64px rgba(0,0,0,0.2);
      max-height: 90vh;
      border: 1px solid var(--hl-border);
    }
    .modal-box--wide { max-width: 740px; }

    .modal-head {
      padding: 22px 24px;
      border-bottom: 1px solid var(--hl-border);
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      flex-shrink: 0;
      background: var(--hl-surface);
    }
    .modal-head__info { display: flex; align-items: center; gap: 14px; }
    .modal-head__badge {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: linear-gradient(135deg, #2D2580, #534AB7);
      display: flex;
      align-items: center;
      justify-content: center;
      color: #fff;
      flex-shrink: 0;
    }
    .modal-head__badge--new { background: linear-gradient(135deg, #0F6E56, #1a8a6e); }
    .modal-head__title { margin: 0; font-size: 18px; font-weight: 800; color: var(--hl-text); }
    .modal-head__sub { margin: 2px 0 0; font-size: 13px; color: var(--hl-text2); }

    .status-ribbon {
      padding: 10px 24px;
      font-size: 13px;
      font-weight: 700;
      display: flex;
      align-items: center;
      gap: 8px;
      letter-spacing: 0.3px;
      flex-shrink: 0;
    }
    .status-ribbon--open { background: #fef2f2; color: #dc2626; }
    .status-ribbon--in_progress { background: #eff6ff; color: #2563eb; }
    .status-ribbon--resolved { background: #ecfdf5; color: #059669; }
    .status-ribbon--closed { background: #f1f5f9; color: #64748b; }
    .status-ribbon--on_hold { background: #fffbeb; color: #d97706; }

    .modal-body {
      padding: 24px;
      overflow-y: auto;
      flex: 1;
    }

    /* Detail grid inside modal */
    .detail-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 18px;
      margin: 0;
    }
    .detail-item { display: flex; flex-direction: column; gap: 4px; }
    .detail-item.full-span { grid-column: 1 / -1; }
    .detail-item dt {
      font-size: 11px;
      font-weight: 700;
      color: var(--hl-text2);
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .detail-item dd {
      font-size: 14px;
      font-weight: 600;
      color: var(--hl-text);
      margin: 0;
    }
    .detail-subject { font-size: 17px; font-weight: 700; color: var(--hl-text); }
    .desc-box, .resolution-box {
      background: var(--hl-surface2);
      border: 1px solid var(--hl-border);
      border-radius: var(--hl-radius-sm);
      padding: 14px;
      font-size: 14px;
      color: var(--hl-text);
      white-space: pre-line;
      line-height: 1.6;
      margin-top: 4px;
    }
    .resolution-box { background: #ecfdf5; border-color: #a7f3d0; color: #065f46; }
    .hl-root.dark .resolution-box { background: rgba(5,150,105,0.15); border-color: rgba(5,150,105,0.3); color: #34d399; }

    /* Resolution form */
    .resolution-form__title {
      margin: 0 0 16px;
      font-size: 14px;
      font-weight: 700;
      color: var(--hl-primary);
      display: flex;
      align-items: center;
      gap: 6px;
    }

    /* Form Grid */
    .form-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
    .full-span { grid-column: 1 / -1; }
    .form-group { display: flex; flex-direction: column; gap: 6px; }
    .form-group label {
      font-size: 12px;
      font-weight: 700;
      color: var(--hl-text);
      user-select: none;
    }
    .form-group input,
    .form-group select,
    .form-group textarea {
      width: 100%;
      padding: 10px 12px;
      border: 1.5px solid var(--hl-border);
      border-radius: var(--hl-radius-sm);
      background: var(--hl-surface2);
      color: var(--hl-text);
      font-size: 14px;
      font-family: inherit;
      transition: 0.2s;
      box-sizing: border-box;
    }
    .form-group input:focus,
    .form-group select:focus,
    .form-group textarea:focus {
      outline: none;
      border-color: var(--hl-primary);
      box-shadow: 0 0 0 3px rgba(45,37,128,0.12);
      background: var(--hl-surface);
    }
    .form-group textarea { resize: vertical; min-height: 100px; }
    .input-error { border-color: #dc2626 !important; }

    .required { color: #dc2626; }
    .char-count { font-size: 11px; color: var(--hl-text3); text-align: right; }
    .form-error {
      display: flex;
      align-items: center;
      gap: 6px;
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #dc2626;
      padding: 10px 14px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 600;
    }

    .modal-foot {
      padding: 16px 24px;
      border-top: 1px solid var(--hl-border);
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 10px;
      background: var(--hl-surface2);
      flex-shrink: 0;
    }

    /* ═══════════════════ Animations ═══════════════════ */
    .animate-slide-up { animation: slideUp 0.35s ease-out; }
    @keyframes slideUp {
      from { opacity: 0; transform: translateY(12px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    .animate-modal-in { animation: modalIn 0.25s cubic-bezier(0.34,1.56,0.64,1); }
    @keyframes modalIn {
      from { opacity: 0; transform: scale(0.94) translateY(10px); }
      to   { opacity: 1; transform: scale(1) translateY(0); }
    }

    /* ═══════════════════ Utility ═══════════════════ */
    .mb-0 { margin-bottom: 0; }
  `]
})
export class HelplineComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private searchSubject = new Subject<string>();

  // State
  isHR = false;
  loading = false;
  saving = false;
  submitting = false;
  submitted = false;
  darkMode = false;

  // Data
  tickets: Ticket[] = [];
  filteredTickets: Ticket[] = [];

  // Server-reported total (used for pagination when no client filter is active)
  serverTotal = 0;

  // Stats
  stats: TicketStats = { total: 0, open: 0, inProgress: 0, resolved: 0 };

  // Pagination
  currentPage = 1;
  pageSize = 10;
  get totalPages(): number {
    const isFiltered = !!(this.searchQuery.trim() || this.filterCategory || this.filterStatus);
    const count = isFiltered ? this.filteredTickets.length : this.serverTotal;
    return Math.ceil(count / this.pageSize);
  }
  get pagedTickets(): Ticket[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredTickets.slice(start, start + this.pageSize);
  }
  get pageNumbers(): number[] {
    return Array.from({ length: this.totalPages }, (_, i) => i + 1);
  }

  // Filters
  searchQuery = '';
  filterCategory = '';
  filterStatus = '';

  // Modals
  showNewTicketModal = false;
  selectedTicket: Ticket | null = null;

  // New Ticket Model
  newTicket = { category: 'hr', priority: 'medium', subject: '', description: '' };

  // Resolution Form
  updateStatusVal = 'in_progress';
  updateNotesVal = '';

  // Category map
  private readonly CATEGORY_MAP: Record<string, string> = {
    payroll: 'Payroll / Salary',
    hr: 'HR Policies',
    attendance: 'Attendance',
    it_support: 'IT Support',
    general: 'General',
    grievance: 'Grievance'
  };

  constructor(
    private api: ApiService,
    private auth: AuthService,
    private notify: NotificationService
  ) {}

  ngOnInit(): void {
    // Restore dark mode preference
    this.darkMode = localStorage.getItem('nk_dark') === '1';

    // Determine role
    const role = this.auth.currentUser?.role;
    this.isHR = ['super_admin', 'master', 'admin', 'hr_mgr'].includes(role || '');

    // Debounced search
    this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      takeUntil(this.destroy$)
    ).subscribe(() => this.applyFilters());

    this.loadTickets();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ── Close modals on Escape key ──
  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.selectedTicket) this.selectedTicket = null;
    if (this.showNewTicketModal) this.showNewTicketModal = false;
  }

  // ── Data Loading ──
  loadTickets(): void {
    this.loading = true;
    this.api.get<{ tickets: Ticket[]; total: number; page: number; limit: number }>('/helpdesk/tickets').pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (res) => {
        this.tickets = res.tickets || [];
        this.serverTotal = res.total ?? this.tickets.length;
        this.applyFilters();
        this.computeStats();
        this.loading = false;
      },
      error: (err) => {
        this.notify.error('Load Error', err.error?.error || 'Failed to fetch tickets.');
        this.loading = false;
      }
    });
  }

  // ── Filters ──
  onSearchInput(): void {
    this.searchSubject.next(this.searchQuery);
  }

  applyFilters(): void {
    const query = this.searchQuery.trim().toLowerCase();
    this.filteredTickets = this.tickets.filter((t) => {
      if (query) {
        const matchFields = [
          t.ticketNumber,
          t.subject,
          t.description,
          t.employeeId?.name || '',
          t.employeeId?.empCode || ''
        ].map(f => f.toLowerCase());
        if (!matchFields.some(f => f.includes(query))) return false;
      }
      if (this.filterCategory && t.category !== this.filterCategory) return false;
      if (this.filterStatus && t.status !== this.filterStatus) return false;
      return true;
    });
    this.currentPage = 1;
  }

  clearFilters(): void {
    this.searchQuery = '';
    this.filterCategory = '';
    this.filterStatus = '';
    this.applyFilters();
  }

  // ── Stats ──
  computeStats(): void {
    this.stats = {
      total: this.tickets.length,
      open: this.tickets.filter(t => t.status === 'open').length,
      inProgress: this.tickets.filter(t => t.status === 'in_progress').length,
      resolved: this.tickets.filter(t => t.status === 'resolved' || t.status === 'closed').length
    };
  }

  // ── Pagination ──
  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
  }

  // ── Dark Mode ──
  toggleDark(): void {
    this.darkMode = !this.darkMode;
    localStorage.setItem('nk_dark', this.darkMode ? '1' : '0');
  }

  // ── Labels & Helpers ──
  getCategoryLabel(category: string): string {
    return this.CATEGORY_MAP[category] || category;
  }

  getStatusLabel(status: string): string {
    const map: Record<string, string> = {
      open: 'Open',
      in_progress: 'In Progress',
      resolved: 'Resolved',
      closed: 'Closed',
      on_hold: 'On Hold'
    };
    return map[status] || status;
  }

  getStatusIcon(status: string): string {
    const map: Record<string, string> = {
      open: 'inbox',
      in_progress: 'pending_actions',
      resolved: 'task_alt',
      closed: 'check_circle',
      on_hold: 'pause_circle'
    };
    return map[status] || 'help';
  }

  trackById(_: number, ticket: Ticket): string {
    return ticket._id;
  }

  // ── Modal Actions ──
  openNewTicket(): void {
    this.submitted = false;
    this.newTicket = { category: 'hr', priority: 'medium', subject: '', description: '' };
    this.showNewTicketModal = true;
  }

  viewTicketDetails(ticket: Ticket): void {
    this.selectedTicket = ticket;
    this.updateStatusVal = ticket.status;
    this.updateNotesVal = ticket.resolutionNotes || '';
  }

  closeDetailModal(): void {
    this.selectedTicket = null;
  }

  // ── Submit New Ticket ──
  submitNewTicket(): void {
    this.submitted = true;
    if (!this.newTicket.subject.trim() || !this.newTicket.description.trim()) {
      return;
    }
    this.submitting = true;
    this.api.post<{ ticket: Ticket }>('/helpdesk/tickets', this.newTicket).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (res) => {
        this.notify.success('Ticket Submitted', `Ticket #${res.ticket.ticketNumber} created successfully.`);
        this.showNewTicketModal = false;
        this.submitted = false;
        this.submitting = false;
        this.newTicket = { category: 'hr', priority: 'medium', subject: '', description: '' };
        this.loadTickets();
      },
      error: (err) => {
        this.notify.error('Submission Failed', err.error?.error || 'Failed to submit ticket.');
        this.submitting = false;
      }
    });
  }

  // ── Save Resolution (HR) ──
  saveTicketResolution(): void {
    if (!this.selectedTicket) return;
    this.saving = true;
    this.api.patch<{ ticket: Ticket }>(
      `/helpdesk/tickets/${this.selectedTicket._id}/status`,
      { status: this.updateStatusVal, notes: this.updateNotesVal }
    ).pipe(takeUntil(this.destroy$)).subscribe({
      next: (res) => {
        this.notify.success(
          'Ticket Updated',
          `Ticket #${res.ticket.ticketNumber} updated to "${this.getStatusLabel(this.updateStatusVal)}".`
        );
        this.selectedTicket = null;
        this.saving = false;
        this.loadTickets();
      },
      error: (err) => {
        this.notify.error('Update Failed', err.error?.error || 'Failed to update ticket status.');
        this.saving = false;
      }
    });
  }
}
