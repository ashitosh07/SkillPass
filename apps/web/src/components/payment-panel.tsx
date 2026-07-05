'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, IndianRupee } from 'lucide-react';
import { useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { useInvoice } from '@/lib/hooks';
import type { PaymentCaptureResult } from '@/lib/types';
import { Button } from './ui/button';
import { Card } from './ui/card';

/**
 * Escrow release for the dev payment gateway: authorize then immediately capture.
 * A production checkout would collect the method via Razorpay's UI between these calls.
 */
export function PaymentPanel({ bookingId }: { bookingId: string }) {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const pay = useMutation({
    mutationFn: async () => {
      await api.post(`/bookings/${bookingId}/payment/intent`, { method: 'UPI' });
      return api.post<PaymentCaptureResult>(`/bookings/${bookingId}/payment/capture`);
    },
    onSuccess: () => {
      setError(null);
      void queryClient.invalidateQueries({ queryKey: ['booking', bookingId] });
      void queryClient.invalidateQueries({ queryKey: ['bookings'] });
    },
    onError: (err) => setError(err instanceof ApiError ? err.message : 'Payment failed.'),
  });

  return (
    <Card className="p-5">
      <h3 className="font-semibold">Payment</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Release the held payment to your professional (dev escrow — UPI simulated).
      </p>
      <Button className="mt-4 w-full" onClick={() => pay.mutate()} disabled={pay.isPending}>
        <IndianRupee className="h-4 w-4" />
        {pay.isPending ? 'Processing…' : 'Pay now'}
      </Button>
      {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
    </Card>
  );
}

export function InvoicePanel({ bookingId, status }: { bookingId: string; status: string }) {
  const { data: invoice, isLoading } = useInvoice(bookingId, status);

  if (isLoading) return null;
  if (!invoice) return null;

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Invoice {invoice.number}</h3>
        <CheckCircle2 className="h-4 w-4 text-success" />
      </div>
      <div className="mt-3 space-y-1.5 text-sm">
        {invoice.lines.map((l, i) => (
          <div key={i} className="flex justify-between text-muted-foreground">
            <span>{l.description}</span>
            <span>₹{l.amount}</span>
          </div>
        ))}
      </div>
      <div className="mt-3 flex justify-between border-t border-border pt-3 font-semibold">
        <span>Total</span>
        <span>₹{invoice.total}</span>
      </div>
    </Card>
  );
}
