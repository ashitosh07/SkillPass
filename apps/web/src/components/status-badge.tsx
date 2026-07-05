import { cn } from '@/lib/cn';

const COLORS: Record<string, string> = {
  MATCHED: 'bg-warning/15 text-warning',
  ACCEPTED: 'bg-primary/15 text-primary',
  ENROUTE: 'bg-primary/15 text-primary',
  ARRIVED: 'bg-primary/15 text-primary',
  STARTED: 'bg-primary/15 text-primary',
  IN_PROGRESS: 'bg-primary/15 text-primary',
  AWAITING_APPROVAL: 'bg-warning/15 text-warning',
  COMPLETED: 'bg-success/15 text-success',
  PAID: 'bg-success/15 text-success',
  REVIEWED: 'bg-success/15 text-success',
  CANCELLED: 'bg-muted text-muted-foreground',
  REJECTED: 'bg-destructive/15 text-destructive',
  NO_SHOW: 'bg-destructive/15 text-destructive',
  DISPUTED: 'bg-destructive/15 text-destructive',
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        'rounded-full px-2 py-0.5 text-xs font-semibold',
        COLORS[status] ?? 'bg-muted text-muted-foreground',
      )}
    >
      {status.replace(/_/g, ' ')}
    </span>
  );
}
