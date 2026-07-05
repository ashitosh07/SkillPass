import { Inject, Injectable } from '@nestjs/common';
import { Page, WorkerCard, toWorkerCard } from './contracts';
import { haversineKm } from './haversine';
import { ISearchRepository, SEARCH_REPOSITORY, SearchFilters } from './ports';

export type SearchSort = 'distance' | 'price' | '-price' | 'trust';

interface Ranked {
  card: WorkerCard;
  distanceKm: number;
  hourlyRate: number | null;
  trustScore: number | null;
  serviceRadiusKm: number;
}

@Injectable()
export class SearchService {
  constructor(@Inject(SEARCH_REPOSITORY) private readonly repo: ISearchRepository) {}

  async nearby(
    filters: SearchFilters,
    sort: SearchSort,
    page: number,
    pageSize: number,
  ): Promise<Page<WorkerCard>> {
    const candidates = await this.repo.findCandidates(filters);

    const ranked: Ranked[] = candidates
      .filter((c) => c.baseLat != null && c.baseLng != null)
      .map((c) => {
        const distanceKm = haversineKm(filters.lat, filters.lng, c.baseLat as number, c.baseLng as number);
        const card = toWorkerCard(c, distanceKm);
        return {
          card,
          distanceKm,
          hourlyRate: c.hourlyRate ? c.hourlyRate.toNumber() : null,
          trustScore: card.trustScore,
          serviceRadiusKm: c.serviceRadiusKm,
        };
      })
      // A match requires the customer to be within the worker's service radius AND
      // the worker to be within the customer's requested search radius.
      .filter((r) => r.distanceKm <= filters.radiusKm && r.distanceKm <= r.serviceRadiusKm);

    this.applySort(ranked, sort);

    const total = ranked.length;
    const start = (page - 1) * pageSize;
    const items = ranked.slice(start, start + pageSize).map((r) => r.card);

    return { items, page, pageSize, total, totalPages: Math.ceil(total / pageSize) };
  }

  private applySort(items: Ranked[], sort: SearchSort): void {
    switch (sort) {
      case 'price':
        items.sort((a, b) => (a.hourlyRate ?? Infinity) - (b.hourlyRate ?? Infinity));
        break;
      case '-price':
        items.sort((a, b) => (b.hourlyRate ?? -Infinity) - (a.hourlyRate ?? -Infinity));
        break;
      case 'trust':
        items.sort((a, b) => (b.trustScore ?? -1) - (a.trustScore ?? -1));
        break;
      default:
        items.sort((a, b) => a.distanceKm - b.distanceKm);
    }
  }
}
