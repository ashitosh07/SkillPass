'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { useMyBookings } from '@/lib/hooks';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { StatusBadge } from '@/components/status-badge';

export default function BookingsPage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [loading, user, router]);

  const { data, isLoading } = useMyBookings('customer', Boolean(user));

  return (
    <div className="container max-w-3xl py-8">
      <h1 className="mb-5 text-2xl font-bold">My bookings</h1>

      {(loading || isLoading) && (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      )}

      {data && data.items.length === 0 && (
        <div className="rounded-lg border border-border p-12 text-center text-muted-foreground">
          No bookings yet.{' '}
          <Link href="/" className="text-primary underline">
            Find a professional
          </Link>
          .
        </div>
      )}

      <div className="space-y-3">
        {data?.items.map((b) => (
          <Link key={b.id} href={`/bookings/${b.id}?role=customer`} className="block">
            <Card className="p-4 transition-colors hover:border-primary/40">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-muted-foreground">{b.code}</span>
                    <StatusBadge status={b.status} />
                  </div>
                  <div className="mt-1 font-semibold">{b.service.name}</div>
                  <div className="truncate text-sm text-muted-foreground">
                    {b.service.category}
                    {b.worker?.headline ? ` · ${b.worker.headline}` : ''}
                  </div>
                </div>
                <div className="shrink-0 text-right text-sm">
                  <div className="font-semibold">
                    {b.finalTotal != null ? `₹${b.finalTotal}` : b.estimatedTotal != null ? `~₹${b.estimatedTotal}` : ''}
                  </div>
                  <div className="text-muted-foreground">{b.address.city}</div>
                </div>
              </div>
              <div className="mt-3 overflow-x-auto text-xs text-muted-foreground">
                {b.timeline.map((t) => t.toStatus.replace(/_/g, ' ')).join(' → ')}
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
