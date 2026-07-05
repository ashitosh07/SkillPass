'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useBooking, isReviewable } from '@/lib/hooks';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { StatusBadge } from '@/components/status-badge';
import { InvoicePanel, PaymentPanel } from '@/components/payment-panel';
import { ReviewPanel } from '@/components/review-panel';

type Role = 'customer' | 'worker';

const CANCELLABLE = ['MATCHED', 'ACCEPTED', 'ENROUTE', 'ARRIVED', 'STARTED', 'IN_PROGRESS'];

export default function BookingDetailPage() {
  const params = useParams<{ id: string }>();
  const search = useSearchParams();
  const router = useRouter();
  const { user, loading } = useAuth();
  const queryClient = useQueryClient();

  const role: Role = search.get('role') === 'worker' ? 'worker' : 'customer';
  const { data: booking, isLoading } = useBooking(params.id, Boolean(user));
  const [error, setError] = useState<string | null>(null);

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['booking', params.id] });
    void queryClient.invalidateQueries({ queryKey: ['bookings'] });
  };

  const action = useMutation({
    mutationFn: (input: { path: string; body?: unknown }) => api.post(`/bookings/${params.id}${input.path}`, input.body),
    onSuccess: () => {
      setError(null);
      invalidate();
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'That action failed.'),
  });

  if (!loading && !user) {
    router.replace('/login');
    return null;
  }

  if (isLoading || !booking) {
    return (
      <div className="container max-w-3xl py-8">
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const s = booking.status;

  return (
    <div className="container max-w-3xl space-y-6 py-8">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-sm text-muted-foreground">{booking.code}</span>
          <StatusBadge status={s} />
        </div>
        <h1 className="mt-1 text-2xl font-bold">{booking.service.name}</h1>
        <p className="text-muted-foreground">
          {booking.service.category}
          {booking.worker?.headline ? ` · ${booking.worker.headline}` : ''}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Details</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 text-sm sm:grid-cols-2">
          <Row label="Address" value={`${booking.address.line1}, ${booking.address.city}`} />
          <Row label="Estimated" value={booking.estimatedTotal != null ? `₹${booking.estimatedTotal}` : '—'} />
          <Row label="Final total" value={booking.finalTotal != null ? `₹${booking.finalTotal}` : '—'} />
          {booking.notes && <Row label="Notes" value={booking.notes} />}
          {booking.cancelReason && <Row label="Reason" value={booking.cancelReason} />}
        </CardContent>
      </Card>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {role === 'worker' ? (
        <WorkerActions
          status={s}
          busy={action.isPending}
          onAction={(path, body) => action.mutate({ path, body })}
        />
      ) : (
        <>
          <CustomerActions
            status={s}
            busy={action.isPending}
            onAction={(path, body) => action.mutate({ path, body })}
          />
          {s === 'COMPLETED' && <PaymentPanel bookingId={booking.id} />}
          {(s === 'PAID' || s === 'REVIEWED') && <InvoicePanel bookingId={booking.id} status={s} />}
          {isReviewable(s) && <ReviewPanel bookingId={booking.id} status={s} />}
        </>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Timeline</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="space-y-2 text-sm">
            {booking.timeline.map((t, i) => (
              <li key={i} className="flex items-center justify-between text-muted-foreground">
                <span className="font-medium text-foreground">{t.toStatus.replace(/_/g, ' ')}</span>
                <span>{new Date(t.at).toLocaleString()}</span>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="font-medium">{value}</div>
    </div>
  );
}

function WorkerActions({
  status,
  busy,
  onAction,
}: {
  status: string;
  busy: boolean;
  onAction: (path: string, body?: unknown) => void;
}) {
  const [otp, setOtp] = useState('');
  const [otpRequested, setOtpRequested] = useState(false);
  const [beforeKey, setBeforeKey] = useState('');
  const [afterKey, setAfterKey] = useState('');
  const [finalTotal, setFinalTotal] = useState('');

  if (status === 'MATCHED') {
    return (
      <ActionCard title="New job request">
        <div className="flex gap-2">
          <Button disabled={busy} onClick={() => onAction('/accept')}>
            Accept
          </Button>
          <Button variant="outline" disabled={busy} onClick={() => onAction('/reject', { reason: 'Not available' })}>
            Decline
          </Button>
        </div>
      </ActionCard>
    );
  }

  if (status === 'ACCEPTED') {
    return (
      <ActionCard title="On your way?">
        <Button disabled={busy} onClick={() => onAction('/enroute')}>
          Mark en route
        </Button>
      </ActionCard>
    );
  }

  if (status === 'ENROUTE') {
    return (
      <ActionCard title="Arrived at the customer?">
        <Button disabled={busy} onClick={() => onAction('/arrive')}>
          Mark arrived
        </Button>
      </ActionCard>
    );
  }

  if (status === 'ARRIVED') {
    return (
      <ActionCard title="Start the job">
        {!otpRequested ? (
          <Button
            disabled={busy}
            onClick={() => {
              onAction('/start-otp/request');
              setOtpRequested(true);
            }}
          >
            Request start code
          </Button>
        ) : (
          <div className="flex gap-2">
            <Input placeholder="Code from customer" value={otp} onChange={(e) => setOtp(e.target.value)} maxLength={8} />
            <Button disabled={busy || !otp} onClick={() => onAction('/start-otp/verify', { code: otp })}>
              Verify
            </Button>
          </div>
        )}
      </ActionCard>
    );
  }

  if (status === 'STARTED' || status === 'IN_PROGRESS') {
    return (
      <ActionCard title="Work in progress">
        <div className="space-y-3">
          <div className="flex gap-2">
            <Input placeholder="Before photo key" value={beforeKey} onChange={(e) => setBeforeKey(e.target.value)} />
            <Button
              variant="outline"
              disabled={busy || !beforeKey}
              onClick={() => {
                onAction('/photos', { phase: 'BEFORE', mediaKey: beforeKey });
                setBeforeKey('');
              }}
            >
              Add
            </Button>
          </div>
          <div className="flex gap-2">
            <Input placeholder="After photo key" value={afterKey} onChange={(e) => setAfterKey(e.target.value)} />
            <Button
              variant="outline"
              disabled={busy || !afterKey}
              onClick={() => {
                onAction('/photos', { phase: 'AFTER', mediaKey: afterKey });
                setAfterKey('');
              }}
            >
              Add
            </Button>
          </div>
          <div className="flex gap-2 border-t border-border pt-3">
            <Input
              type="number"
              placeholder="Final total (₹, optional)"
              value={finalTotal}
              onChange={(e) => setFinalTotal(e.target.value)}
            />
            <Button
              disabled={busy}
              onClick={() => onAction('/complete', finalTotal ? { finalTotal: Number(finalTotal) } : undefined)}
            >
              Mark complete
            </Button>
          </div>
        </div>
      </ActionCard>
    );
  }

  return <TerminalMessage status={status} />;
}

function CustomerActions({
  status,
  busy,
  onAction,
}: {
  status: string;
  busy: boolean;
  onAction: (path: string, body?: unknown) => void;
}) {
  if (status === 'AWAITING_APPROVAL') {
    return (
      <ActionCard title="Job marked complete — approve the work?">
        <div className="flex gap-2">
          <Button disabled={busy} onClick={() => onAction('/approve')}>
            Approve
          </Button>
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => onAction('/dispute', { reason: 'Work not satisfactory' })}
          >
            Raise a dispute
          </Button>
        </div>
      </ActionCard>
    );
  }

  if (status === 'DISPUTED') {
    return (
      <Card className="p-5 text-sm text-muted-foreground">
        Your dispute has been raised. Our support team is reviewing it.
      </Card>
    );
  }

  if (CANCELLABLE.includes(status)) {
    return (
      <div className="flex justify-end">
        <Button variant="outline" size="sm" disabled={busy} onClick={() => onAction('/cancel', { reason: 'Changed my mind' })}>
          Cancel booking
        </Button>
      </div>
    );
  }

  if (status === 'CANCELLED' || status === 'REJECTED' || status === 'NO_SHOW') {
    return <TerminalMessage status={status} />;
  }

  return null;
}

function ActionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="p-5">
      <h3 className="mb-3 font-semibold">{title}</h3>
      {children}
    </Card>
  );
}

function TerminalMessage({ status }: { status: string }) {
  return (
    <Card className="p-5 text-sm text-muted-foreground">
      This booking is {status.replace(/_/g, ' ').toLowerCase()}. No further action needed.
    </Card>
  );
}
