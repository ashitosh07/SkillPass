import { Injectable } from '@nestjs/common';
import { BookingStatus, KycStatus } from '@prisma/client';
import { PrismaService } from '../../../infra/prisma/prisma.service';
import { CurrentSnapshot, ITrustRepository, SaveSnapshotInput, TrustAggregates } from '../application/ports';

const COMPLETED_STATUSES = [BookingStatus.COMPLETED, BookingStatus.PAID, BookingStatus.REVIEWED];
const CANCELLED_STATUSES = [BookingStatus.CANCELLED, BookingStatus.NO_SHOW];

@Injectable()
export class PrismaTrustRepository implements ITrustRepository {
  constructor(private readonly prisma: PrismaService) {}

  async workerExists(workerId: string): Promise<boolean> {
    return (await this.prisma.workerProfile.count({ where: { id: workerId } })) > 0;
  }

  async gatherAggregates(workerId: string): Promise<TrustAggregates> {
    const [verifiedKycCount, ratingAgg, jobsCompleted, cancelledCount, totalAssigned, repeatGroups] =
      await Promise.all([
        this.prisma.kycVerification.count({ where: { workerId, status: KycStatus.VERIFIED } }),
        this.prisma.review.aggregate({
          where: { workerId, isPublished: true },
          _avg: { rating: true },
          _count: true,
        }),
        this.prisma.booking.count({ where: { workerId, status: { in: COMPLETED_STATUSES } } }),
        this.prisma.booking.count({ where: { workerId, status: { in: CANCELLED_STATUSES } } }),
        this.prisma.booking.count({ where: { workerId } }),
        this.prisma.booking.groupBy({
          by: ['customerId'],
          where: { workerId, status: { in: COMPLETED_STATUSES } },
          _count: { customerId: true },
          having: { customerId: { _count: { gte: 2 } } },
        }),
      ]);

    return {
      verifiedKycCount,
      ratingAvg: ratingAgg._avg.rating ?? 0,
      ratingCount: ratingAgg._count,
      jobsCompleted,
      cancelledCount,
      totalAssigned,
      repeatCustomers: repeatGroups.length,
    };
  }

  async saveSnapshot(workerId: string, data: SaveSnapshotInput): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.trustScoreSnapshot.updateMany({ where: { workerId, isCurrent: true }, data: { isCurrent: false } });
      await tx.trustScoreSnapshot.create({
        data: {
          workerId,
          score: data.score,
          band: data.band,
          modelVersion: data.modelVersion,
          triggerEvent: data.triggerEvent,
          isCurrent: true,
          factors: {
            create: data.factors.map((f) => ({
              factor: f.factor,
              rawValue: f.rawValue,
              weight: f.weight,
              contribution: f.contribution,
            })),
          },
        },
      });
    });
  }

  getCurrent(workerId: string): Promise<CurrentSnapshot | null> {
    return this.prisma.trustScoreSnapshot.findFirst({
      where: { workerId, isCurrent: true },
      include: { factors: true },
    });
  }

  async ensureBadge(code: string, name: string): Promise<string> {
    const badge = await this.prisma.badge.upsert({
      where: { code },
      update: {},
      create: { code, name },
      select: { id: true },
    });
    return badge.id;
  }

  async awardBadge(workerId: string, badgeId: string): Promise<void> {
    await this.prisma.workerBadge.upsert({
      where: { workerId_badgeId: { workerId, badgeId } },
      update: {},
      create: { workerId, badgeId },
    });
  }

  async listBadges(workerId: string): Promise<{ code: string; name: string }[]> {
    const rows = await this.prisma.workerBadge.findMany({
      where: { workerId },
      include: { badge: { select: { code: true, name: true } } },
    });
    return rows.map((r) => ({ code: r.badge.code, name: r.badge.name }));
  }
}
