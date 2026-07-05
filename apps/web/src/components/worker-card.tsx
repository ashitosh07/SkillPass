import { CheckCircle2, MapPin } from 'lucide-react';
import Link from 'next/link';
import type { WorkerCard as WorkerCardType } from '@/lib/types';
import { Badge } from './ui/badge';
import { Card } from './ui/card';
import { TrustPill } from './trust-score';

export function WorkerCardItem({ w }: { w: WorkerCardType }) {
  const name = w.displayName ?? w.headline ?? 'Professional';
  const initials = name.slice(0, 2).toUpperCase();

  return (
    <Link href={`/w/${w.slug}`} className="group block">
      <Card className="h-full p-5 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
        <div className="flex items-start gap-4">
          <div className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-accent text-lg font-semibold text-accent-foreground">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-1 truncate font-semibold">
                {name}
                {w.isAvailable && <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />}
              </h3>
              <TrustPill score={w.trustScore} />
            </div>
            <p className="truncate text-sm text-muted-foreground">{w.headline ?? '—'}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {w.categories.slice(0, 3).map((c) => (
                <Badge key={c} className="bg-muted text-muted-foreground">
                  {c}
                </Badge>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-sm">
          <span className="flex items-center gap-1 text-muted-foreground">
            <MapPin className="h-4 w-4" />
            {w.distanceKm} km away
          </span>
          <span className="font-semibold">{w.hourlyRate != null ? `₹${w.hourlyRate}/hr` : '—'}</span>
        </div>
      </Card>
    </Link>
  );
}
