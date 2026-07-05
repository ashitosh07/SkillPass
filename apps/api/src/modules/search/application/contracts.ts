import { WorkerCandidate } from './ports';

export interface WorkerCard {
  id: string;
  slug: string | null;
  displayName: string | null;
  headline: string | null;
  categories: string[];
  skills: string[];
  hourlyRate: number | null;
  distanceKm: number;
  isAvailable: boolean;
  languages: string[];
  trustScore: number | null; // populated once the trust module ships
}

export interface Page<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export function toWorkerCard(worker: WorkerCandidate, distanceKm: number): WorkerCard {
  const categories = [...new Set(worker.skills.map((s) => s.skill.category.name))];
  const snapshot = worker.trustSnapshots[0];
  return {
    id: worker.id,
    slug: worker.publicSlug,
    displayName: worker.user.displayName,
    headline: worker.headline,
    categories,
    skills: worker.skills.map((s) => s.skill.name),
    hourlyRate: worker.hourlyRate ? worker.hourlyRate.toNumber() : null,
    distanceKm: Math.round(distanceKm * 10) / 10,
    isAvailable: worker.isAvailable,
    languages: worker.languages,
    trustScore: snapshot ? snapshot.score.toNumber() : null,
  };
}
