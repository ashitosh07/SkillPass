import { Review } from '@prisma/client';

export interface CreateReviewData {
  bookingId: string;
  customerId: string;
  workerId: string;
  rating: number;
  comment: string | null;
  mediaKeys: string[];
}

export const REVIEW_REPOSITORY = Symbol('REVIEW_REPOSITORY');

export interface IReviewRepository {
  existsForBooking(bookingId: string): Promise<boolean>;
  create(data: CreateReviewData): Promise<Review>;
  listForWorker(workerId: string): Promise<Review[]>;
  aggregate(workerId: string): Promise<{ average: number; count: number }>;
  workerExists(workerId: string): Promise<boolean>;

  // --- admin moderation ---
  listAll(page: number, pageSize: number): Promise<{ items: Review[]; total: number }>;
  setPublished(reviewId: string, isPublished: boolean): Promise<Review | null>;
}
