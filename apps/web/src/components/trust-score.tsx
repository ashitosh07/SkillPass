import { ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { TrustBreakdown } from '@/lib/types';
import { Badge } from './ui/badge';
import { Card } from './ui/card';

function tone(score: number): string {
  if (score >= 85) return 'bg-primary/15 text-primary';
  if (score >= 70) return 'bg-success/15 text-success';
  if (score >= 50) return 'bg-warning/15 text-warning';
  return 'bg-muted text-muted-foreground';
}

function humanize(factor: string): string {
  return factor.replace(/([A-Z])/g, ' $1').trim();
}

export function TrustPill({ score }: { score: number | null }) {
  if (score == null) {
    return (
      <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
        New
      </span>
    );
  }
  return (
    <span
      className={cn('inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold', tone(score))}
    >
      <ShieldCheck className="h-3 w-3" />
      {score.toFixed(0)}
    </span>
  );
}

export function TrustScoreCard({ trust }: { trust: TrustBreakdown }) {
  const score = trust.score ?? 0;
  const circumference = 100.5; // 2·π·16

  return (
    <Card className="p-5">
      <div className="flex items-center gap-4">
        <div className="relative grid h-20 w-20 place-items-center">
          <svg className="h-20 w-20 -rotate-90" viewBox="0 0 36 36">
            <circle cx="18" cy="18" r="16" fill="none" className="stroke-muted" strokeWidth="3" />
            <circle
              cx="18"
              cy="18"
              r="16"
              fill="none"
              className="stroke-primary"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={`${(score / 100) * circumference} ${circumference}`}
            />
          </svg>
          <span className="absolute text-xl font-bold">{trust.score != null ? score.toFixed(0) : '—'}</span>
        </div>
        <div>
          <div className="text-sm text-muted-foreground">Trust Score</div>
          <div className="text-xl font-semibold capitalize">{trust.band.toLowerCase()}</div>
          {trust.badges.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {trust.badges.map((b) => (
                <Badge key={b.code} className="bg-accent text-accent-foreground">
                  {b.name}
                </Badge>
              ))}
            </div>
          )}
        </div>
      </div>

      {trust.factors.length > 0 && (
        <div className="mt-5 space-y-2.5">
          {trust.factors.map((f) => {
            const max = f.weight * 100;
            const pct = max > 0 ? Math.min(100, (f.contribution / max) * 100) : 0;
            return (
              <div key={f.factor}>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">{humanize(f.factor)}</span>
                  <span className="font-medium">+{f.contribution}</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
