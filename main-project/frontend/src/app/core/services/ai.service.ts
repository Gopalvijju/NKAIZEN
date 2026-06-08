/* eslint-disable @typescript-eslint/no-explicit-any -- HTTP API response types; pending typed DTOs */
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

export interface AiResponse {
  response: string;
  tokensUsed?: any;
  model?: string;
  mode?: 'live' | 'local' | 'local_fallback' | 'error';
  error?: boolean;
}

export interface AiStatus {
  ok: boolean;
  mode: 'live' | 'local';
  model: string;
  features: Record<string, boolean>;
}

@Injectable({ providedIn: 'root' })
export class AiService {
  constructor(private api: ApiService) {}

  /** Check AI engine status & mode */
  getStatus(): Observable<AiStatus> {
    return this.api.get<AiStatus>('/ai/status');
  }

  /** Main query with optional conversation history */
  query(message: string, history?: { role: string; content: string }[]): Observable<AiResponse> {
    return this.api.post<AiResponse>('/ai/query', { message, history });
  }

  /** Chatbot query with history */
  chatbot(message: string, history?: { role: string; content: string }[]): Observable<AiResponse> {
    return this.api.post<AiResponse>('/ai/chatbot', { message, history });
  }

  checkTriggers(eventType: string, data: any): Observable<any> {
    return this.api.post('/ai/triggers', { eventType, data });
  }
}
