import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from './services/auth.service';
import { ApiService } from './services/api.service';
import { DashboardService } from './services/dashboard.service';
import { CrmService } from './services/crm.service';
import { HrService } from './services/hr.service';
import { PayrollService } from './services/payroll.service';
import { OperationsService } from './services/operations.service';
import { FinanceService } from './services/finance.service';
import { ComplianceService } from './services/compliance.service';
import { AiService } from './services/ai.service';
import { SocketService } from './services/socket.service';
import { NotificationService } from './services/notification.service';
import { AuthGuard } from './guards/auth.guard';
import { RoleGuard } from './guards/role.guard';

@NgModule({
  imports: [CommonModule],
  providers: [
    AuthService, ApiService, DashboardService, CrmService,
    HrService, PayrollService, OperationsService, FinanceService,
    ComplianceService, AiService, SocketService, NotificationService,
    AuthGuard, RoleGuard
  ]
})
export class CoreModule {}
