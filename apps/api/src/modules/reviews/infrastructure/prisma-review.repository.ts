import { Injectable } from '@nestjs/common';
import { Review } from '@prisma/client';
import { PrismaService } from '../../../infra/prisma/prisma.service';
import { CreateReviewData, IReviewRepository } from '../application/ports';

@Injectable()
export class PrismaReviewRepository implements IReviewRepository {
  constructor(private readonly prisma: PrismaService) {}

  async existsForBooking(bookingId: string): Promise<boolean> {
    return (await this.prisma.review.count({ where: { bookingId } })) > 0;
  }

  create(data: CreateReviewData): Promise<Review> {
    return this.prisma.review.create({
      data: {
        bookingId: data.bookingId,
        customerId: data.customerId,
        workerId: data.workerId,
        rating: data.rating,
        comment: data.comment,
        mediaKeys: data.mediaKeys,
      },
    });
  }

  listForWorker(workerId: string): Promise<Review[]> {
    return this.prisma.review.findMany({
      where: { workerId, isPublished: true },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async aggregate(workerId: string): Promise<{ average: number; count: number }> {
    const agg = await this.prisma.review.aggregate({
      where: { workerId, isPublished: true },
      _avg: { rating: true },
      _count: true,
    });
    return { average: Math.round((agg._avg.rating ?? 0) * 100) / 100, count: agg._count };
  }

  async workerExists(workerId: string): Promise<boolean> {
    return (await this.prisma.workerProfile.count({ where: { id: workerId } })) > 0;
  }

  async listAll(page: number, pageSize: number): Promise<{ items: Review[]; total: number }> {
    const [items, total] = await Promise.all([
      this.prisma.review.findMany({
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.review.count(),
    ]);
    return { items, total };
  }

  async setPublished(reviewId: string, isPublished: boolean): Promise<Review | null> {
    const exists = await this.prisma.review.count({ where: { id: reviewId } });
    if (exists === 0) return null;
    return this.prisma.review.update({ where: { id: reviewId }, data: { isPublished, isModerated: true } });
  }
}
