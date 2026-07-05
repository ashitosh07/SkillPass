'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { RatingInput } from './rating-input';

export function ReviewPanel({ bookingId, status }: { bookingId: string; status: string }) {
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [alreadyReviewed, setAlreadyReviewed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = useMutation({
    mutationFn: () => api.post(`/bookings/${bookingId}/review`, { rating, comment: comment || undefined }),
    onSuccess: () => {
      setError(null);
      void queryClient.invalidateQueries({ queryKey: ['booking', bookingId] });
      void queryClient.invalidateQueries({ queryKey: ['bookings'] });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.code === 'Review.AlreadyReviewed') {
        setAlreadyReviewed(true);
        return;
      }
      setError(err instanceof ApiError ? err.message : 'Could not submit the review.');
    },
  });

  if (status === 'REVIEWED' || alreadyReviewed || submit.isSuccess) {
    return (
      <Card className="flex items-center gap-2 p-5 text-sm text-muted-foreground">
        <CheckCircle2 className="h-5 w-5 text-success" />
        Thanks — your review has been posted.
      </Card>
    );
  }

  return (
    <Card className="p-5">
      <h3 className="font-semibold">Leave a review</h3>
      <div className="mt-3">
        <RatingInput value={rating} onChange={setRating} />
      </div>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="How did it go? (optional)"
        rows={3}
        className="mt-3 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      <Button
        className="mt-3 w-full"
        disabled={rating === 0 || submit.isPending}
        onClick={() => submit.mutate()}
      >
        {submit.isPending ? 'Submitting…' : 'Submit review'}
      </Button>
      {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
    </Card>
  );
}
