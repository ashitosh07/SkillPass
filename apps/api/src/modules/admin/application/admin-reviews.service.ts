import { Injectable } from '@nestjs/common';
import { ReviewModerationService } from '../../reviews/application/review-moderation.service';
import { AuditLogService } from './audit-log.service';

@Injectable()
export class AdminReviewsService {
  constructor(
    private readonly moderation: ReviewModerationService,
    private readonly audit: AuditLogService,
  ) {}

  list(page: number, pageSize: number) {
    return this.moderation.listAll(page, pageSize);
  }

  async hide(adminUserId: string, reviewId: string) {
    await this.moderation.hide(reviewId);
    await this.audit.record({
      actorId: adminUserId,
      action: 'review.hidden',
      entityType: 'Review',
      entityId: reviewId,
    });
  }

  async restore(adminUserId: string, reviewId: string) {
    await this.moderation.restore(reviewId);
    await this.audit.record({
      actorId: adminUserId,
      action: 'review.restored',
      entityType: 'Review',
      entityId: reviewId,
    });
  }
}
