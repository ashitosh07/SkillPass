'use client';

import { useState, type ReactNode } from 'react';
import { useCategories, useSearch } from '@/lib/hooks';
import { cn } from '@/lib/cn';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { WorkerCardItem } from '@/components/worker-card';

// Seed data is centred on Pune; a production build would use the browser's geolocation.
const PUNE = { lat: 18.5204, lng: 73.8567 };
const SORTS = [
  { v: 'trust', l: 'Top rated' },
  { v: 'distance', l: 'Nearest' },
  { v: 'price', l: 'Lowest price' },
];

export default function HomePage() {
  const [category, setCategory] = useState<string | undefined>(undefined);
  const [sort, setSort] = useState('trust');
  const [availableNow, setAvailableNow] = useState(false);

  const { data: categories } = useCategories();
  const { data, isLoading, isError } = useSearch({ ...PUNE, radiusKm: 15, sort, category, availableNow });

  return (
    <>
      <section className="border-b border-border bg-gradient-to-b from-accent/40 to-background">
        <div className="container py-14 text-center">
          <div className="mx-auto max-w-2xl animate-fade-in-up">
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
              Hire <span className="text-primary">verified</span> professionals you can trust
            </h1>
            <p className="mt-4 text-lg text-muted-foreground">
              Electricians, plumbers, AC technicians and more — every one KYC-verified, with a portable Trust Score.
            </p>
          </div>
          <div className="mx-auto mt-8 flex max-w-3xl flex-wrap justify-center gap-2">
            <Chip active={!category} onClick={() => setCategory(undefined)}>
              All
            </Chip>
            {categories?.map((c) => (
              <Chip key={c.slug} active={category === c.slug} onClick={() => setCategory(c.slug)}>
                {c.name}
              </Chip>
            ))}
          </div>
        </div>
      </section>

      <section className="container py-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">
            {data ? `${data.total} professional${data.total === 1 ? '' : 's'} near you` : 'Finding professionals…'}
          </h2>
          <div className="flex items-center gap-2">
            <Button
              variant={availableNow ? 'default' : 'outline'}
              size="sm"
              onClick={() => setAvailableNow((v) => !v)}
            >
              Available now
            </Button>
            <div className="flex rounded-md border border-border p-0.5">
              {SORTS.map((s) => (
                <button
                  key={s.v}
                  onClick={() => setSort(s.v)}
                  className={cn(
                    'rounded px-2.5 py-1 text-xs font-medium transition-colors',
                    sort === s.v ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {s.l}
                </button>
              ))}
            </div>
          </div>
        </div>

        {isError && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-8 text-center text-sm text-muted-foreground">
            Couldn&apos;t reach the API. Start the backend on <code className="font-mono">:4000</code> and retry.
          </div>
        )}

        {isLoading && (
          <Grid>
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-40" />
            ))}
          </Grid>
        )}

        {data && data.items.length === 0 && (
          <div className="rounded-lg border border-border p-12 text-center text-muted-foreground">
            No professionals match your filters yet.
          </div>
        )}

        {data && data.items.length > 0 && (
          <Grid>
            {data.items.map((w) => (
              <WorkerCardItem key={w.id} w={w} />
            ))}
          </Grid>
        )}
      </section>
    </>
  );
}

function Grid({ children }: { children: ReactNode }) {
  return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>;
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'rounded-full border px-4 py-1.5 text-sm font-medium transition-colors',
        active ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:bg-muted',
      )}
    >
      {children}
    </button>
  );
}
