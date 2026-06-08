/* eslint-disable @typescript-eslint/no-explicit-any -- HTTP API response types; pending typed DTOs */
import { Injectable, isDevMode } from '@angular/core';

/**
 * Enterprise Telemetry Service for Real-User Monitoring (RUM).
 * Scaffolding for Sentry / OpenTelemetry integration.
 */
@Injectable({
  providedIn: 'root'
})
export class TelemetryService {
  constructor() {
    this.init();
  }

  private init() {
    if (isDevMode()) {
      console.log('Telemetry: Developer Mode active. Skipping production monitoring.');
      return;
    }

    // Example Sentry Initialization (Scaffold)
    // Sentry.init({
    //   dsn: "https://your-sentry-dsn@sentry.io/project",
    //   integrations: [new Sentry.BrowserTracing()],
    //   tracesSampleRate: 1.0,
    // });

    console.log('Telemetry: Enterprise RUM initialized.');
  }

  logEvent(name: string, properties?: any) {
    // In production, this would send to Sentry/Otel
    console.log(`Telemetry Event: ${name}`, properties);
  }

  logError(error: any) {
    // In production, this would send to Sentry/Otel
    console.error(`Telemetry Error Captured:`, error);
  }
}
