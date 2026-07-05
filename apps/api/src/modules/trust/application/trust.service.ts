import { Inject, Injectable } from '@nestjs/common';
import { TrustErrors } from '../trust.errors';
import { ITrustRepository, TRUST_REPOSITORY, TrustAggregates } from './ports';
import { ComputedScore, computeTrust } from './scoring';

export interface TrustBreakdown {
  workerId: string;
  score: number | null;
  band: string;
  modelVersion: string | null;
  computedAt: Date | null;
  factors: { factor: string; rawValue: number; weight: number; contribution: number }[];
  badges: { code: string; name: string }[];
}

const MODEL_VERSION = 'v1';

@Injectable()
export class TrustService {
  constructor(@Inject(TRUST_REPOSITORY) private readonly repo: ITrustRepository) {}

  /**
   * Recompute and snapshot a worker's Trust Score. Called after events that change
   * the inputs (job completed/paid, review posted). Idempotent and cheap.
   */
  async recomputeForWorker(workerId: string, triggerEvent: string): Promise<void> {
    if (!(await this.repo.workerExists(workerId))) return;

    const agg = await this.repo.gatherAggregates(workerId);
    const cancellationRate = agg.totalAssigned > 0 ? agg.cancelledCount / agg.totalAssigned : 0;

    const computed = computeTrust({
      verifiedKycCount: agg.verifiedKycCount,
      ratingAvg: agg.ratingAvg,
      ratingCount: agg.ratingCount,
      jobsCompleted: agg.jobsCompleted,
      cancellationRate,
      repeatCustomers: agg.repeatCustomers,
    });

    await this.repo.saveSnapshot(workerId, {
      score: computed.score,
      band: computed.band,
      modelVersion: MODEL_VERSION,
      triggerEvent,
      factors: computed.factors,
    });

    await this.evaluateBadges(workerId, agg, computed);
  }

  async getBreakdown(workerId: string): Promise<TrustBreakdown> {
    if (!(await this.repo.workerExists(workerId))) throw TrustErrors.workerNotFound();

    const [current, badges] = await Promise.all([
      this.repo.getCurrent(workerId),
      this.repo.listBadges(workerId),
    ]);

    if (!current) {
      return { workerId, score: null, band: 'NEW', modelVersion: null, computedAt: null, factors: [], badges };
    }

    return {
      workerId,
      score: current.score.toNumber(),
      band: current.band,
      modelVersion: current.modelVersion,
      computedAt: current.computedAt,
      factors: current.factors.map((f) => ({
        factor: f.factor,
        rawValue: f.rawValue.toNumber(),
        weight: f.weight.toNumber(),
        contribution: f.contribution.toNumber(),
      })),
      badges,
    };
  }

  private async evaluateBadges(workerId: string, agg: TrustAggregates, computed: ComputedScore): Promise<void> {
    if (agg.verifiedKycCount >= 1) {
      await this.repo.awardBadge(workerId, await this.repo.ensureBadge('VERIFIED', 'Verified'));
    }
    if (agg.jobsCompleted >= 1) {
      await this.repo.awardBadge(workerId, await this.repo.ensureBadge('FIRST_JOB', 'First Job'));
    }
    if (computed.band === 'GOLD' || computed.band === 'PLATINUM') {
      await this.repo.awardBadge(workerId, await this.repo.ensureBadge('GOLD', 'Gold Worker'));
    }
  }
}
