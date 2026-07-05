import { Review } from '@prisma/client';

export interface ReviewView {
  id: string;
  rating: number;
  comment: string | null;
  mediaKeys: string[];
  createdAt: Date;
}

export interface WorkerReviews {
  workerId: string;
  average: number;
  count: number;
  reviews: ReviewView[];
}

export const toReviewView = (r: Review): ReviewView => ({
  id: r.id,
  rating: r.rating,
  comment: r.comment,
  mediaKeys: r.mediaKeys,
  createdAt: r.createdAt,
});
