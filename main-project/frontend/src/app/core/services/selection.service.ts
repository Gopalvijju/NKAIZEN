import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export type Division = 'IT' | 'Non-IT' | 'Both';

export interface BranchOption {
  name: string;
  location: string;
}

@Injectable({ providedIn: 'root' })
export class SelectionService {
  // Platform is currently scoped to Non-IT only — default and lock to Non-IT.
  private activeDivisionSubject = new BehaviorSubject<Division>('Non-IT');
  private activeBranchSubject = new BehaviorSubject<BranchOption | null>(this.getStoredBranch());

  activeDivision$ = this.activeDivisionSubject.asObservable();
  activeBranch$   = this.activeBranchSubject.asObservable();

  constructor() {
    // Force Non-IT regardless of any previously stored value (IT focus is paused).
    localStorage.setItem('nk_active_division', 'Non-IT');
    this.activeDivisionSubject.next('Non-IT');
  }

  get activeDivision(): Division { return this.activeDivisionSubject.value; }
  get activeBranch(): BranchOption | null { return this.activeBranchSubject.value; }

  setDivision(division: Division): void {
    localStorage.setItem('nk_active_division', division);
    this.activeDivisionSubject.next(division);
  }

  setBranch(branch: BranchOption): void {
    localStorage.setItem('nk_active_branch', JSON.stringify(branch));
    this.activeBranchSubject.next(branch);
  }

  private getStoredBranch(): BranchOption | null {
    try {
      const raw = localStorage.getItem('nk_active_branch');
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }
}
