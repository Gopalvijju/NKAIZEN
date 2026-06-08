/* eslint-disable @typescript-eslint/no-explicit-any -- HTTP API response types; pending typed DTOs */
import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, Observable, Subject, tap, takeUntil } from 'rxjs';
import { ApiService } from '@core/services/api.service';
import { NotificationService } from '@core/services/notification.service';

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

export interface TicketFilters {
  search?: string;
  category?: string;
  status?: string;
  page?: number;
  limit?: number;
}

export interface TicketsResponse {
  tickets: Ticket[];
  total: number;
  page: number;
  limit: number;
}

export interface TicketStats {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
  closed: number;
  onHold: number;
}

/**
 * HelplineService
 *
 * Central service for the HR Helpline feature.
 * Manages state (tickets BehaviorSubject), API calls,
 * and exposes reactive streams to components.
 */
@Injectable({ providedIn: 'root' })
export class HelplineService implements OnDestroy {
  private readonly BASE = '/helpdesk';
  private destroy$ = new Subject<void>();

  // ── State Streams ──────────────────────────────────────────────────────────
  private ticketsSubject = new BehaviorSubject<Ticket[]>([]);
  private loadingSubject = new BehaviorSubject<boolean>(false);
  private statsSubject = new BehaviorSubject<TicketStats | null>(null);

  /** Observable list of all loaded tickets */
  tickets$: Observable<Ticket[]> = this.ticketsSubject.asObservable();
  /** Observable loading indicator */
  loading$: Observable<boolean> = this.loadingSubject.asObservable();
  /** Observable stats summary */
  stats$: Observable<TicketStats | null> = this.statsSubject.asObservable();

  constructor(
    private api: ApiService,
    private notify: NotificationService
  ) {}

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ── Getters for synchronous access ────────────────────────────────────────
  get tickets(): Ticket[] { return this.ticketsSubject.value; }
  get isLoading(): boolean { return this.loadingSubject.value; }

  // ── Load Tickets ───────────────────────────────────────────────────────────
  /**
   * Fetches tickets from the API and updates the tickets$ stream.
   * @param filters Optional server-side query filters
   */
  loadTickets(filters?: TicketFilters): void {
    this.loadingSubject.next(true);
    const params: Record<string, any> = {};
    if (filters?.search) params['search'] = filters.search;
    if (filters?.category) params['category'] = filters.category;
    if (filters?.status) params['status'] = filters.status;
    if (filters?.page) params['page'] = filters.page;
    if (filters?.limit) params['limit'] = filters.limit;

    this.api.get<TicketsResponse>(`${this.BASE}/tickets`, params)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          this.ticketsSubject.next(res.tickets || []);
          this.loadingSubject.next(false);
        },
        error: (err) => {
          this.notify.error('Load Error', err.error?.error || 'Failed to fetch tickets.');
          this.loadingSubject.next(false);
        }
      });
  }

  // ── Get Single Ticket ──────────────────────────────────────────────────────
  getTicket(id: string): Observable<{ ticket: Ticket }> {
    return this.api.get<{ ticket: Ticket }>(`${this.BASE}/tickets/${id}`);
  }

  // ── Create Ticket ──────────────────────────────────────────────────────────
  /**
   * Submits a new help ticket.
   * Optimistically appends the new ticket to the local state.
   */
  createTicket(payload: { category: string; priority: string; subject: string; description: string }):
    Observable<{ ticket: Ticket }> {
    return this.api.post<{ ticket: Ticket }>(`${this.BASE}/tickets`, payload).pipe(
      tap((res) => {
        // Prepend to local state (optimistic)
        this.ticketsSubject.next([res.ticket, ...this.ticketsSubject.value]);
      })
    );
  }

  // ── Update Ticket Status ───────────────────────────────────────────────────
  /**
   * Updates a ticket's status and resolution notes (HR only).
   * Refreshes the local state after success.
   */
  updateTicketStatus(
    ticketId: string,
    status: string,
    notes: string
  ): Observable<{ ticket: Ticket }> {
    return this.api.patch<{ ticket: Ticket }>(
      `${this.BASE}/tickets/${ticketId}/status`,
      { status, notes }
    ).pipe(
      tap((res) => {
        // Update in-place in the local state
        const updated = this.ticketsSubject.value.map(t =>
          t._id === ticketId ? { ...t, ...res.ticket } : t
        );
        this.ticketsSubject.next(updated);
      })
    );
  }

  // ── Delete Ticket ──────────────────────────────────────────────────────────
  deleteTicket(ticketId: string): Observable<{ message: string }> {
    return this.api.delete<{ message: string }>(`${this.BASE}/tickets/${ticketId}`).pipe(
      tap(() => {
        this.ticketsSubject.next(
          this.ticketsSubject.value.filter(t => t._id !== ticketId)
        );
      })
    );
  }

  // ── Category Label ─────────────────────────────────────────────────────────
  getCategoryLabel(category: string): string {
    const map: Record<string, string> = {
      payroll: 'Payroll / Salary',
      hr: 'HR Policies',
      attendance: 'Attendance',
      it_support: 'IT Support',
      general: 'General',
      grievance: 'Grievance'
    };
    return map[category] || category;
  }

  // ── Status Label ───────────────────────────────────────────────────────────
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
}
