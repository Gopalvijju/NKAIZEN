/* eslint-disable @typescript-eslint/no-explicit-any -- API response data; pending typed DTOs */
import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { AiService } from '@core/services/ai.service';
import { AuthService } from '@core/services/auth.service';
import { SharedModule } from '@shared/shared.module';

interface ChatMessage {
  role: 'user' | 'ai';
  content: string;
  timestamp: Date;
}

@Component({
  selector: 'nk-ai-assistant',
  standalone: true,
  imports: [SharedModule],
  template: `
    <div class="ai-page">
      <div class="ai-left">
        <div class="chat-container">
          <div class="chat-header">
            <span class="ai-icon">🤖</span>
            <div>
              <div class="chat-title">NKAIZEN AI Assistant</div>
              <div class="chat-sub">Cross-sector · Role-aware · Compliance-proactive</div>
            </div>
            <span class="live-badge" [class.local]="isLocalMode" [class.live]="!isLocalMode">
              ● {{isLocalMode ? 'Local Intelligence' : 'Live Claude'}}
            </span>
          </div>

          <div class="chat-body" #chatBody>
            <div *ngFor="let msg of messages" class="msg" [class.user]="msg.role === 'user'" [class.ai]="msg.role === 'ai'">
              <!-- Render as plain text — never [innerHTML] with AI-generated content (XSS risk) -->
              <div class="msg-text">{{ msg.content }}</div>
            </div>
            <div *ngIf="loading" class="msg ai typing">
              <span class="dot-pulse"></span> {{isLocalMode ? 'Processing...' : 'Claude is thinking...'}}
            </div>
          </div>

          <div class="chat-input">
            <input #msgInput type="text" [(ngModel)]="inputMessage" placeholder="Ask about payroll, pipeline, compliance, deployment..." (keydown.enter)="send()">
            <button (click)="send()" [disabled]="!inputMessage.trim() || loading">Send</button>
          </div>
        </div>

        <!-- Quick actions -->
        <div class="quick-actions">
          <div class="qa-title">⚡ Quick Actions</div>
          <div class="qa-grid">
            <button *ngFor="let q of quickPrompts" (click)="quickAsk(q.text)" class="qa-btn">{{q.icon}} {{q.label}}</button>
          </div>
        </div>
      </div>

      <div class="ai-right">
        <div class="capabilities card">
          <h3>🧠 AI Engine Capabilities</h3>
          <div class="cap-list">
            <div class="cap-item" *ngFor="let cap of capabilities">
              <span class="cap-icon">{{cap.icon}}</span>
              <div><strong>{{cap.title}}</strong><br><small>{{cap.desc}}</small></div>
            </div>
          </div>
        </div>

        <div class="engine-status card" style="margin-top:12px">
          <h3>📡 Engine Status</h3>
          <div class="status-row"><span>Mode:</span> <strong>{{isLocalMode ? '🟡 Local' : '🟢 Live'}}</strong></div>
          <div class="status-row"><span>Model:</span> <strong>{{activeModel}}</strong></div>
          <div class="status-row"><span>History:</span> <strong>{{messages.length}} messages</strong></div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .ai-page { padding: 24px; display: grid; grid-template-columns: 1fr 320px; gap: 20px; }
    .ai-left { display: flex; flex-direction: column; gap: 16px; }
    .chat-container { background: #fff; border: 1px solid #e2e6f0; border-radius: 12px; overflow: hidden; display: flex; flex-direction: column; }
    .chat-header { padding: 14px 18px; background: linear-gradient(135deg, #2D2580, #534AB7, #0F6E56); color: #fff; display: flex; align-items: center; gap: 10px; }
    .ai-icon { font-size: 24px; }
    .chat-title { font-size: 14px; font-weight: 600; }
    .chat-sub { font-size: 11px; opacity: 0.8; }
    .live-badge { margin-left: auto; font-size: 11px; background: rgba(255,255,255,0.15); padding: 3px 10px; border-radius: 20px; }
    .live-badge.local { background: #fbbf24; color: #000; font-weight: 800; }
    .live-badge.live { background: #10b981; color: #fff; font-weight: 800; }
    .chat-body { padding: 16px; min-height: 320px; max-height: 420px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; }
    .msg { max-width: 80%; padding: 10px 14px; border-radius: 12px; font-size: 13px; line-height: 1.6; }
    .msg.ai { background: #f7f8fc; border: 1px solid #e2e6f0; align-self: flex-start; border-radius: 12px 12px 12px 3px; }
    .msg.user { background: linear-gradient(135deg, #2D2580, #0F6E56); color: #fff; align-self: flex-end; border-radius: 12px 12px 3px 12px; }
    .msg.typing { color: #8a90a8; font-style: italic; }
    .chat-input { display: flex; gap: 8px; padding: 12px 16px; border-top: 1px solid #e2e6f0; }
    .chat-input input { flex: 1; padding: 10px 14px; border: 1px solid #e2e6f0; border-radius: 8px; font-size: 13px; outline: none; }
    .chat-input input:focus { border-color: #534AB7; }
    .chat-input button { padding: 10px 18px; background: linear-gradient(135deg, #2D2580, #0F6E56); color: #fff; border: none; border-radius: 8px; font-size: 13px; font-weight: 500; cursor: pointer; }
    .chat-input button:disabled { opacity: 0.5; }
    .quick-actions { background: #fff; border: 1px solid #e2e6f0; border-radius: 12px; padding: 16px; }
    .qa-title { font-size: 13px; font-weight: 600; margin-bottom: 10px; }
    .qa-grid { display: flex; flex-wrap: wrap; gap: 6px; }
    .qa-btn { padding: 6px 12px; border-radius: 20px; border: 1px solid #e2e6f0; background: #f7f8fc; font-size: 12px; cursor: pointer; }
    .qa-btn:hover { background: #eeedfe; border-color: #afa9ec; }
    .ai-right { }
    .card { background: #fff; border: 1px solid #e2e6f0; border-radius: 12px; padding: 16px; }
    .card h3 { font-size: 14px; font-weight: 600; margin-bottom: 12px; }
    .cap-list { display: flex; flex-direction: column; gap: 10px; }
    .cap-item { display: flex; gap: 10px; padding: 8px; border-radius: 8px; background: #f7f8fc; }
    .cap-icon { font-size: 18px; }
    .cap-item strong { font-size: 12px; color: #1a1d2e; }
    .cap-item small { font-size: 11px; color: #8a90a8; }
    .status-row { display: flex; justify-content: space-between; padding: 6px 0; font-size: 12px; border-bottom: 1px solid #f0f0f5; }
    .status-row span { color: #8a90a8; }
    @media (max-width: 768px) { .ai-page { grid-template-columns: 1fr; } .ai-right { display: none; } }
  `]
})
export class AiAssistantComponent implements OnInit {
  @ViewChild('chatBody') chatBody!: ElementRef;
  messages: ChatMessage[] = [];
  inputMessage = '';
  loading = false;
  isLocalMode = true;
  activeModel = 'Detecting...';

  quickPrompts = [
    { icon: '💰', label: 'Run May Payroll', text: 'Run payroll for May — Security division' },
    { icon: '💻', label: 'IT Project Risk', text: 'Which IT projects are at risk this month?' },
    { icon: '📄', label: 'Expiring Contracts', text: 'Show me contracts expiring in 60 days' },
    { icon: '🔒', label: 'PF Filing', text: 'Generate the PF ECR filing summary for April' },
    { icon: '🛡️', label: 'Deployment', text: 'Give me today deployment status for all security sites' },
    { icon: '⏳', label: 'Overdue', text: 'Which clients have invoices overdue beyond 45 days?' }
  ];

  capabilities = [
    { icon: '🔍', title: 'Anomaly Detection', desc: 'Auto-flags payroll outliers, attendance anomalies' },
    { icon: '📅', title: 'Compliance Prediction', desc: 'Surfaces PF/ESI/PT deadlines proactively' },
    { icon: '💡', title: 'Revenue Forecast', desc: 'Weighted pipeline × probability' },
    { icon: '🤝', title: 'Cross-Module Triggers', desc: 'Deal won → workforce req. Invoice overdue → reminder' },
    { icon: '🌐', title: 'Multi-Language', desc: 'Hindi, Tamil, Telugu for field staff' },
    { icon: '⚙️', title: 'Payroll AI', desc: 'Auto-calculate statutory, detect violations' }
  ];

  constructor(private aiService: AiService, private authService: AuthService) {}

  ngOnInit() {
    // Check AI engine status
    this.aiService.getStatus().subscribe({
      next: (status) => {
        this.isLocalMode = status.mode === 'local';
        this.activeModel = status.model;
      },
      error: () => {
        this.isLocalMode = true;
        this.activeModel = 'NKAIZEN-LOCAL-INTEL-V2';
      }
    });

    const name = this.authService.currentUser?.name || 'Admin';
    this.messages.push({
      role: 'ai',
      content: `Good ${this.getGreeting()}, ${name} 👋<br><br>I'm your NKAIZEN AI assistant. I can help with payroll processing, CRM pipeline, compliance alerts, deployment status, and more across IT and Non-IT sectors.<br><br>How can I help you today?`,
      timestamp: new Date()
    });
  }

  send() {
    if (!this.inputMessage.trim() || this.loading) return;
    const text = this.inputMessage.trim();
    this.messages.push({ role: 'user', content: text, timestamp: new Date() });
    this.inputMessage = '';
    this.loading = true;
    this.scrollToBottom();

    // Build conversation history for context
    const history = this.messages.map(m => ({ role: m.role, content: m.content }));

    this.aiService.query(text, history).subscribe({
      next: (res: any) => {
        this.isLocalMode = res.mode === 'local' || res.mode === 'local_fallback';
        if (res.model) this.activeModel = res.model;
        this.messages.push({ role: 'ai', content: res.response.replace(/\n/g, '<br>'), timestamp: new Date() });
        this.loading = false;
        this.scrollToBottom();
      },
      error: () => {
        this.messages.push({ role: 'ai', content: 'Sorry, I encountered an error. Please try again.', timestamp: new Date() });
        this.loading = false;
      }
    });
  }

  quickAsk(text: string) { this.inputMessage = text; this.send(); }

  private scrollToBottom() {
    setTimeout(() => {
      if (this.chatBody) this.chatBody.nativeElement.scrollTop = this.chatBody.nativeElement.scrollHeight;
    }, 100);
  }

  private getGreeting(): string {
    const h = new Date().getHours();
    return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
  }
}
