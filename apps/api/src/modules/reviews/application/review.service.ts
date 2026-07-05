import { Inject, Injectable } from '@nestjs/common';
import { BookingStatus } from '@prisma/client';
import { BookingService } from '../../bookings/application/booking.service';
import { NotificationService } from '../../notifications/application/notification.service';
import { NotificationTemplates } from '../../notifications/application/templates';
import { TrustService } from '../../trust/application/trust.service';
import { ReviewErrors } from '../reviews.errors';
import { ReviewView, WorkerReviews, toReviewView } from './contracts';
import { IReviewRepository, REVIEW_REPOSITORY } from './ports';

const REVIEWABLE: BookingStatus[] = [BookingStatus.COMPLETED, BookingStatus.PAID, BookingStatus.REVIEWED];

export interface CreateReviewInput {
  rating: number;
  comment?: string;
  mediaKeys?: string[];
}

@Injectable()
export class ReviewService {
  constructor(
    @Inject(REVIEW_REPOSITORY) private readonly repo: IReviewRepository,
    private readonly bookings: BookingService,
    private readonly trust: TrustService,
    private readonly notifications: NotificationService,
  ) {}

  async create(userId: string, bookingId: string, input: CreateReviewInput): Promise<ReviewView> {
    const booking = await this.bookings.internalFind(bookingId);
    if (!booking) throw ReviewErrors.bookingNotFound();
    if (booking.customer.userId !== userId) throw ReviewErrors.forbidden();
    if (!REVIEWABLE.includes(booking.status)) throw ReviewErrors.notReviewable();
    if (!booking.workerId) throw ReviewErrors.noWorker();
    if (await this.repo.existsForBooking(bookingId)) throw ReviewErrors.alreadyReviewed();

    const review = await this.repo.create({
      bookingId,
      customerId: booking.customerId,
      workerId: booking.workerId,
      rating: input.rating,
      comment: input.comment ?? null,
      mediaKeys: input.mediaKeys ?? [],
    });

    // PAID → REVIEWED (no-op if not yet paid), then refresh the worker's Trust Score.
    await this.bookings.internalMarkReviewed(bookingId);
    await this.trust.recomputeForWorker(booking.workerId, 'ReviewPublished');

    if (booking.worker) {
      await this.notifications.notify(booking.worker.userId, NotificationTemplates.ReviewPosted, {
        rating: input.rating,
      });
    }

    return toReviewView(review);
  }

  async listForWorker(workerId: string): Promise<WorkerReviews> {
    if (!(await this.repo.workerExists(workerId))) throw ReviewErrors.workerNotFound();
    const [agg, reviews] = await Promise.all([this.repo.aggregate(workerId), this.repo.listForWorker(workerId)]);
    return { workerId, average: agg.average, count: agg.count, reviews: reviews.map(toReviewView) };
  }
}
