import { SearchService } from './search.service';

function candidate(o: { id: string; lat: number; lng: number; hourlyRate: number; serviceRadiusKm?: number }) {
  return {
    id: o.id,
    publicSlug: `slug-${o.id}`,
    headline: 'Pro',
    hourlyRate: { toNumber: () => o.hourlyRate },
    baseLat: o.lat,
    baseLng: o.lng,
    serviceRadiusKm: o.serviceRadiusKm ?? 20,
    isAvailable: true,
    languages: ['en'],
    user: { displayName: null },
    skills: [],
    trustSnapshots: [],
  };
}

// Pune city centre
const CENTER = { lat: 18.5204, lng: 73.8567 };

describe('SearchService', () => {
  it('excludes workers beyond the search radius', async () => {
    const near = candidate({ id: 'near', lat: 18.5204, lng: 73.8567, hourlyRate: 500 });
    const nashik = candidate({ id: 'far', lat: 19.9975, lng: 73.7898, hourlyRate: 300 }); // ~165 km away

    const repo = { findCandidates: jest.fn().mockResolvedValue([near, nashik]) };
    const service = new SearchService(repo as any);

    const result = await service.nearby({ ...CENTER, radiusKm: 10 } as any, 'distance', 1, 20);

    expect(result.items.map((i) => i.id)).toEqual(['near']);
    expect(result.total).toBe(1);
  });

  it('sorts by price ascending when requested', async () => {
    const pricey = candidate({ id: 'pricey', lat: 18.5204, lng: 73.8567, hourlyRate: 500 });
    const cheap = candidate({ id: 'cheap', lat: 18.53, lng: 73.86, hourlyRate: 200 });

    const repo = { findCandidates: jest.fn().mockResolvedValue([pricey, cheap]) };
    const service = new SearchService(repo as any);

    const result = await service.nearby({ ...CENTER, radiusKm: 10 } as any, 'price', 1, 20);

    expect(result.items.map((i) => i.hourlyRate)).toEqual([200, 500]);
  });

  it('paginates', async () => {
    const many = Array.from({ length: 5 }, (_, i) =>
      candidate({ id: `w${i}`, lat: 18.5204 + i * 0.001, lng: 73.8567, hourlyRate: 100 + i }),
    );
    const repo = { findCandidates: jest.fn().mockResolvedValue(many) };
    const service = new SearchService(repo as any);

    const result = await service.nearby({ ...CENTER, radiusKm: 10 } as any, 'distance', 2, 2);
    expect(result.items).toHaveLength(2);
    expect(result.total).toBe(5);
    expect(result.totalPages).toBe(3);
  });
});
