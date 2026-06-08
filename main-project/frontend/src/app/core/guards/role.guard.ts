import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

import { SelectionService } from '../services/selection.service';

@Injectable({ providedIn: 'root' })
export class RoleGuard implements CanActivate {
  constructor(
    private authService: AuthService, 
    private selectionService: SelectionService,
    private router: Router
  ) {}

  canActivate(route: ActivatedRouteSnapshot): boolean {
    const user = this.authService.currentUser;
    if (!user) return false;

    // 1. Division Check
    const requiredDiv = route.data['division'];
    const activeDiv = this.selectionService.activeDivision;
    if (requiredDiv && activeDiv !== 'Both' && requiredDiv !== activeDiv) {
      this.router.navigate(['/dashboard']);
      return false;
    }

    // 2. Role Check
    const allowedRoles = route.data['roles'] as string[];
    if (!allowedRoles || this.authService.hasRole(...allowedRoles)) return true;

    this.router.navigate(['/dashboard']);
    return false;
  }
}
