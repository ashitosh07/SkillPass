import { TrustBand } from '@prisma/client';
import { bayesianRating, computeTrust } from './scoring';

describe('Trust scoring v1', () => {
  it('Bayesian rating pulls a single 5-star toward the platform mean', () => {
    // One 5.0 should NOT read as 5.0
    const smoothed = bayesianRating(5, 1);
    expect(smoothed).toBeGreaterThan(4.3);
    expect(smoothed).toBeLessThan(4.5);
    // Many consistent 5.0s converge toward 5
    expect(bayesianRating(5, 500)).toBeGreaterThan(4.9);
  });

  it('scores a fully-verified, well-rated, experienced worker in the GOLD/PLATINUM range', () => {
    const result = computeTrust({
      verifiedKycCount: 2,
      ratingAvg: 4.9,
      ratingCount: 200,
      jobsCompleted: 80,
      cancellationRate: 0.02,
      repeatCustomers: 15,
    });
    expect(result.score).toBeGreaterThanOrEqual(85);
    expect(result.band).toBe(TrustBand.PLATINUM);
    expect(result.factors).toHaveLength(5);
    // contributions sum to the score
    const sum = Math.round(result.factors.reduce((s, f) => s + f.contribution, 0) * 100) / 100;
    expect(sum).toBe(result.score);
  });

  it('gives a brand-new worker a NEW/low band and never exceeds 100', () => {
    const result = computeTrust({
      verifiedKycCount: 0,
      ratingAvg: 0,
      ratingCount: 0,
      jobsCompleted: 0,
      cancellationRate: 0,
      repeatCustomers: 0,
    });
    expect(result.score).toBeLessThanOrEqual(100);
    // no identity, no reviews (regresses to mean), no jobs, but perfect reliability by default
    expect([TrustBand.NEW, TrustBand.BRONZE, TrustBand.SILVER]).toContain(result.band);
  });

  it('penalises a high cancellation rate', () => {
    const base = {
      verifiedKycCount: 2,
      ratingAvg: 4.8,
      ratingCount: 50,
      jobsCompleted: 40,
      repeatCustomers: 5,
    };
    const reliable = computeTrust({ ...base, cancellationRate: 0.0 });
    const flaky = computeTrust({ ...base, cancellationRate: 0.5 });
    expect(flaky.score).toBeLessThan(reliable.score);
  });
});
