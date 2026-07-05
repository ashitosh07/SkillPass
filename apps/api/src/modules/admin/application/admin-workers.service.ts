import { Injectable } from '@nestjs/common';
import { OnboardingStatus } from '@prisma/client';
import { NotificationService } from '../../notifications/application/notification.service';
import { NotificationTemplates } from '../../notifications/application/templates';
import { WorkerApprovalService } from '../../workers/application/worker-approval.service';
import { AuditLogService } from './audit-log.service';

@Injectable()
export class AdminWorkersService {
  constructor(
    private readonly approvals: WorkerApprovalService,
    private readonly notifications: NotificationService,
    private readonly audit: AuditLogService,
  ) {}

  listByStatus(status: OnboardingStatus, page: number, pageSize: number) {
    return this.approvals.listByStatus(status, page, pageSize);
  }

  async approve(adminUserId: string, workerId: string) {
    const outcome = await this.approvals.approve(workerId);
    await this.notifications.notify(outcome.userId, NotificationTemplates.WorkerApproved, {});
    await this.audit.record({
      actorId: adminUserId,
      action: 'worker.approved',
      entityType: 'WorkerProfile',
      entityId: workerId,
    });
    return outcome;
  }

  async reject(adminUserId: string, workerId: string, reason?: string) {
    const outcome = await this.approvals.reject(workerId);
    await this.notifications.notify(outcome.userId, NotificationTemplates.WorkerRejected, { reason: reason ?? null });
    await this.audit.record({
      actorId: adminUserId,
      action: 'worker.rejected',
      entityType: 'WorkerProfile',
      entityId: workerId,
      data: reason ? { reason } : undefined,
    });
    return outcome;
  }
}
