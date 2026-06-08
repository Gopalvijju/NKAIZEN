import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class OnboardingService {
  constructor(private api: ApiService) {}

  register(payload: { name: string; email: string; password: string; mobile: string; companyName: string }): Observable<{ orgId: string }> {
    return this.api.post('/public/register', payload);
  }

  verifyEmail(email: string, otp: string): Observable<{ token: string; orgId: string }> {
    return this.api.post('/public/verify-email', { email, otp });
  }

  getState(): Observable<{ currentStep: number; completedSteps: number[]; org: any }> {
    return this.api.get('/onboarding/state');
  }

  saveStep(step: number, data: any): Observable<{ step: number; saved: boolean }> {
    return this.api.patch(`/onboarding/step/${step}`, data);
  }
}
