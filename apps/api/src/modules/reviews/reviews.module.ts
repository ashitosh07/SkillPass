import { Module } from '@nestjs/common';
import { BookingsModule } from '../bookings/bookings.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { TrustModule } from '../trust/trust.module';
import { ReviewsController } from './api/reviews.controller';
import { ReviewService } from './application/review.service';
import { ReviewModerationService } from './application/review-moderation.service';
import { REVIEW_REPOSITORY } from './application/ports';
import { PrismaReviewRepository } from './infrastructure/prisma-review.repository';

@Module({
  imports: [BookingsModule, TrustModule, NotificationsModule],
  controllers: [ReviewsController],
  providers: [
    ReviewService,
    ReviewModerationService,
    { provide: REVIEW_REPOSITORY, useClass: PrismaReviewRepository },
  ],
  exports: [ReviewModerationService],
})
export class ReviewsModule {}
