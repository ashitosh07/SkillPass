import { Inject, Injectable } from '@nestjs/common';
import { ReviewErrors } from '../reviews.errors';
import { ReviewView, toReviewView } from './contracts';
import { IReviewRepository, REVIEW_REPOSITORY } from './ports';

export interface ModeratedReviewView extends ReviewView {
  workerId: string;
  isPublished: boolean;
}

/** Admin-facing review moderation. Consumed by the admin module. */
@Injectable()
export class ReviewModerationService {
  constructor(@Inject(REVIEW_REPOSITORY) private readonly repo: IReviewRepository) {}

  async listAll(page: number, pageSize: number) {
    const { items, total } = await this.repo.listAll(page, pageSize);
    return {
      items: items.map((r) => ({ ...toReviewView(r), workerId: r.workerId, isPublished: r.isPublished })),
      page,
      pageSize,
      total,
    };
  }

  async hide(reviewId: string): Promise<void> {
    const review = await this.repo.setPublished(reviewId, false);
    if (!review) throw ReviewErrors.reviewNotFound();
  }

  async restore(reviewId: string): Promise<void> {
    const review = await this.repo.setPublished(reviewId, true);
    if (!review) throw ReviewErrors.reviewNotFound();
  }
}
