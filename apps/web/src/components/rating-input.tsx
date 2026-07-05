'use client';

import { Star } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/cn';

export function RatingInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [hover, setHover] = useState(0);

  return (
    <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
      {Array.from({ length: 5 }, (_, i) => i + 1).map((n) => (
        <button
          key={n}
          type="button"
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
          onMouseEnter={() => setHover(n)}
          onClick={() => onChange(n)}
          className="p-0.5"
        >
          <Star
            className={cn(
              'h-7 w-7 transition-colors',
              (hover || value) >= n ? 'fill-warning text-warning' : 'text-muted',
            )}
          />
        </button>
      ))}
    </div>
  );
}
