'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { useMyBookings } from '@/lib/hooks';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { StatusBadge } from '@/components/status-badge';

export default function DashboardPage() {
  const router = useRouter();
  const { user, isWorker, loading } = useAuth();

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [loading, user, router]);

  const { data, isLoading } = useMyBookings('worker', Boolean(user));

  return (
    <div className="container max-w-3xl py-8">
      <h1 className="text-2xl font-bold">Worker dashboard</h1>
      {!loading && user && !isWorker && (
        <p className="mt-2 text-sm text-muted-foreground">
          You&apos;re not registered as a worker yet — your assigned jobs will appear here once you are.
        </p>
      )}

      <div className="mt-5 space-y-3">
        {(loading || isLoading) &&
          Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24" />)}

        {data && data.items.length === 0 && (
          <div className="rounded-lg border border-border p-12 text-center text-muted-foreground">
            No jobs assigned yet.
          </div>
        )}

        {data?.items.map((b) => (
          <Link key={b.id} href={`/bookings/${b.id}?role=worker`} className="block">
            <Card className="p-4 transition-colors hover:border-primary/40">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-muted-foreground">{b.code}</span>
                    <StatusBadge status={b.status} />
                  </div>
                  <div className="mt-1 font-semibold">{b.service.name}</div>
                  <div className="truncate text-sm text-muted-foreground">
                    {b.address.line1}, {b.address.city}
                  </div>
                </div>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
