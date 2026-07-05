import { Prisma, TrustBand } from '@prisma/client';
import { ComputedFactor } from './scoring';

export interface TrustAggregates {
  verifiedKycCount: number;
  ratingAvg: number;
  ratingCount: number;
  jobsCompleted: number;
  cancelledCount: number;
  totalAssigned: number;
  repeatCustomers: number;
}

export type CurrentSnapshot = Prisma.TrustScoreSnapshotGetPayload<{ include: { factors: true } }>;

export interface SaveSnapshotInput {
  score: number;
  band: TrustBand;
  modelVersion: string;
  triggerEvent: string;
  factors: ComputedFactor[];
}

export const TRUST_REPOSITORY = Symbol('TRUST_REPOSITORY');

export interface ITrustRepository {
  workerExists(workerId: string): Promise<boolean>;
  gatherAggregates(workerId: string): Promise<TrustAggregates>;
  saveSnapshot(workerId: string, data: SaveSnapshotInput): Promise<void>;
  getCurrent(workerId: string): Promise<CurrentSnapshot | null>;
  ensureBadge(code: string, name: string): Promise<string>;
  awardBadge(workerId: string, badgeId: string): Promise<void>;
  listBadges(workerId: string): Promise<{ code: string; name: string }[]>;
}
