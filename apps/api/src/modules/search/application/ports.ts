import { Prisma } from '@prisma/client';

export const searchInclude = {
  user: { select: { displayName: true } },
  skills: { include: { skill: { include: { category: true } } } },
  trustSnapshots: { where: { isCurrent: true }, take: 1 },
} satisfies Prisma.WorkerProfileInclude;

export type WorkerCandidate = Prisma.WorkerProfileGetPayload<{ include: typeof searchInclude }>;

export interface SearchFilters {
  category?: string; // category slug
  lat: number;
  lng: number;
  radiusKm: number;
  maxPrice?: number;
  availableNow?: boolean;
  language?: string;
}

export const SEARCH_REPOSITORY = Symbol('SEARCH_REPOSITORY');

export interface ISearchRepository {
  /** Coarse DB filter; distance filtering + ranking happen in the service. */
  findCandidates(filters: SearchFilters): Promise<WorkerCandidate[]>;
}
