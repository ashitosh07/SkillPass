import { TrustBand } from '@prisma/client';

export interface TrustFactorInput {
  verifiedKycCount: number;
  ratingAvg: number; // 0..5 raw average
  ratingCount: number;
  jobsCompleted: number;
  cancellationRate: number; // 0..1
  repeatCustomers: number;
}

export interface ComputedFactor {
  factor: string;
  rawValue: number;
  weight: number;
  contribution: number;
}

export interface ComputedScore {
  score: number;
  band: TrustBand;
  factors: ComputedFactor[];
}

const PLATFORM_MEAN_RATING = 4.3;
const BAYES_PRIOR = 10;

/** Bayesian-smoothed rating: a 1-review 5.0 cannot outrank a 200-review 4.8. */
export function bayesianRating(avg: number, count: number): number {
  if (count <= 0) return PLATFORM_MEAN_RATING;
  return (BAYES_PRIOR * PLATFORM_MEAN_RATING + avg * count) / (BAYES_PRIOR + count);
}

const WEIGHTS = {
  identity: 0.25,
  rating: 0.35,
  experience: 0.15,
  reliability: 0.15,
  loyalty: 0.1,
} as const;

/** Trust Score v1 — a weighted sum of normalized factors, 0..100. */
export function computeTrust(input: TrustFactorInput): ComputedScore {
  const smoothedRating = bayesianRating(input.ratingAvg, input.ratingCount);

  const norm = {
    identity: clamp01(input.verifiedKycCount / 2), // Aadhaar + PAN = full
    rating: clamp01(smoothedRating / 5),
    experience: clamp01(input.jobsCompleted / 50),
    reliability: 1 - clamp01(input.cancellationRate),
    loyalty: clamp01(input.repeatCustomers / 10),
  };

  const factors: ComputedFactor[] = [
    factor('IdentityVerification', input.verifiedKycCount, WEIGHTS.identity, norm.identity),
    factor('AverageRating', round2(smoothedRating), WEIGHTS.rating, norm.rating),
    factor('JobsCompleted', input.jobsCompleted, WEIGHTS.experience, norm.experience),
    factor('Reliability', round4(1 - input.cancellationRate), WEIGHTS.reliability, norm.reliability),
    factor('RepeatCustomers', input.repeatCustomers, WEIGHTS.loyalty, norm.loyalty),
  ];

  const score = round2(factors.reduce((sum, f) => sum + f.contribution, 0));
  return { score, band: bandFor(score), factors };
}

export function bandFor(score: number): TrustBand {
  if (score >= 85) return TrustBand.PLATINUM;
  if (score >= 70) return TrustBand.GOLD;
  if (score >= 50) return TrustBand.SILVER;
  if (score >= 30) return TrustBand.BRONZE;
  return TrustBand.NEW;
}

function factor(name: string, rawValue: number, weight: number, norm: number): ComputedFactor {
  return { factor: name, rawValue, weight, contribution: round2(norm * weight * 100) };
}

const clamp01 = (n: number): number => Math.max(0, Math.min(1, n));
const round2 = (n: number): number => Math.round(n * 100) / 100;
const round4 = (n: number): number => Math.round(n * 10000) / 10000;
