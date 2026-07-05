import { Module } from '@nestjs/common';
import { BookingsModule } from '../bookings/bookings.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { ReviewsModule } from '../reviews/reviews.module';
import { WorkersModule } from '../workers/workers.module';
import { AdminController } from './api/admin.controller';
import { AdminDisputesService } from './application/admin-disputes.service';
import { AdminReviewsService } from './application/admin-reviews.service';
import { AdminWorkersService } from './application/admin-workers.service';
import { AuditLogService } from './application/audit-log.service';
import { AUDIT_LOG_REPOSITORY } from './application/ports';
import { PrismaAuditLogRepository } from './infrastructure/prisma-audit-log.repository';

@Module({
  imports: [WorkersModule, BookingsModule, ReviewsModule, NotificationsModule],
  controllers: [AdminController],
  providers: [
    AdminWorkersService,
    AdminDisputesService,
    AdminReviewsService,
    AuditLogService,
    { provide: AUDIT_LOG_REPOSITORY, useClass: PrismaAuditLogRepository },
  ],
})
export class AdminModule {}
