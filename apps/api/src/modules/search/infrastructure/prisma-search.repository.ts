import { Injectable } from '@nestjs/common';
import { OnboardingStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../../infra/prisma/prisma.service';
import { ISearchRepository, SearchFilters, WorkerCandidate, searchInclude } from '../application/ports';

const CANDIDATE_CAP = 500;

@Injectable()
export class PrismaSearchRepository implements ISearchRepository {
  constructor(private readonly prisma: PrismaService) {}

  findCandidates(filters: SearchFilters): Promise<WorkerCandidate[]> {
    const where: Prisma.WorkerProfileWhereInput = {
      // Only KYC-approved workers are discoverable — a worker awaiting review,
      // or rejected, must not be searchable even though they have a public slug.
      onboardingStatus: OnboardingStatus.APPROVED,
      publicSlug: { not: null },
      baseLat: { not: null },
      baseLng: { not: null },
      deletedAt: null,
    };

    if (filters.availableNow) {
      where.isAvailable = true;
    }
    if (filters.maxPrice != null) {
      where.hourlyRate = { lte: filters.maxPrice };
    }
    if (filters.language) {
      where.languages = { has: filters.language };
    }
    if (filters.category) {
      where.skills = { some: { skill: { category: { slug: filters.category } } } };
    }

    return this.prisma.workerProfile.findMany({
      where,
      include: searchInclude,
      take: CANDIDATE_CAP,
    });
  }
}
