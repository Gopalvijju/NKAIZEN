/* eslint-disable @typescript-eslint/no-explicit-any -- HTTP API response types; pending typed DTOs */
import { Injectable, Inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { DOCUMENT } from '@angular/common';
import { environment } from '@env/environment';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';

export interface Branding {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  logoUrl?: string;
  faviconUrl?: string;
}

@Injectable({ providedIn: 'root' })
export class BrandingService {
  private currentBrandingSubject = new BehaviorSubject<Branding | null>(null);
  currentBranding$ = this.currentBrandingSubject.asObservable();

  constructor(
    private http: HttpClient,
    @Inject(DOCUMENT) private document: Document
  ) {}

  loadBranding(orgId: string): Observable<any> {
    return this.http.get<{ branding: Branding, name: string }>(`${environment.apiUrl}/public/branding/${orgId}`).pipe(
      tap(res => {
        this.applyBranding(res.branding);
        this.currentBrandingSubject.next(res.branding);
      }),
      catchError(_err => {
        console.warn('Failed to load branding, using defaults');
        return of(null);
      })
    );
  }

  private applyBranding(branding: Branding): void {
    const root = this.document.documentElement;
    
    if (branding.primaryColor) {
      root.style.setProperty('--nk-primary', branding.primaryColor);
    }
    if (branding.secondaryColor) {
      root.style.setProperty('--nk-mid', branding.secondaryColor);
    }
    if (branding.accentColor) {
      root.style.setProperty('--nk-accent', branding.accentColor);
    }

    // Update Favicon if provided
    if (branding.faviconUrl) {
      const link: HTMLLinkElement | null = this.document.querySelector("link[rel*='icon']");
      if (link) {
        link.href = branding.faviconUrl;
      }
    }
  }

  resetBranding(): void {
    const root = this.document.documentElement;
    root.style.removeProperty('--nk-primary');
    root.style.removeProperty('--nk-mid');
    root.style.removeProperty('--nk-accent');
    this.currentBrandingSubject.next(null);
  }
}
