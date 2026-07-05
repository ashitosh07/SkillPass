'use client';

import { CheckCircle2, Languages, Star } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { cn } from '@/lib/cn';
import { useReviews, useTrust, useWorkerProfile } from '@/lib/hooks';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { TrustScoreCard } from '@/components/trust-score';

export default function WorkerProfilePage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  const { data: profile, isLoading } = useWorkerProfile(slug);
  const workerId = profile?.id;
  const { data: trust } = useTrust(workerId);
  const { data: reviews } = useReviews(workerId);

  if (isLoading) {
    return (
      <div className="container py-8">
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }
  if (!profile) {
    return <div className="container py-20 text-center text-muted-foreground">This profile could not be found.</div>;
  }

  const name = profile.displayName ?? profile.headline ?? 'Professional';

  return (
    <div className="container grid gap-6 py-8 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <Card className="p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <div className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl bg-accent text-2xl font-bold text-accent-foreground">
              {name.slice(0, 2).toUpperCase()}
            </div>
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold">{name}</h1>
                {profile.isAvailable && (
                  <Badge className="bg-success/15 text-success">
                    <CheckCircle2 className="mr-1 h-3 w-3" />
                    Available
                  </Badge>
                )}
              </div>
              <p className="text-muted-foreground">{profile.headline}</p>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                {profile.yearsExperience != null && <span>{profile.yearsExperience} yrs experience</span>}
                {profile.hourlyRate != null && <span className="font-semibold text-foreground">₹{profile.hourlyRate}/hr</span>}
                {profile.languages.length > 0 && (
                  <span className="flex items-center gap-1">
                    <Languages className="h-4 w-4" />
                    {profile.languages.join(', ')}
                  </span>
                )}
              </div>
            </div>
          </div>

          {profile.bio && <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{profile.bio}</p>}

          {Object.keys(profile.verifications).length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {Object.entries(profile.verifications).map(([kind, status]) => (
                <Badge key={kind} className="bg-muted text-muted-foreground">
                  <CheckCircle2 className="mr-1 h-3 w-3 text-success" />
                  {kind.toUpperCase()} {status === 'VERIFIED' ? 'verified' : status.toLowerCase()}
                </Badge>
              ))}
            </div>
          )}

          {workerId && (
            <Link href={`/book/${workerId}`} className={cn(buttonVariants({ size: 'lg' }), 'mt-6 w-full sm:w-auto')}>
              Book {name.split(' ')[0]}
            </Link>
          )}
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Skills</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {profile.skills.length === 0 && <span className="text-sm text-muted-foreground">No skills listed.</span>}
              {profile.skills.map((s) => (
                <Badge key={s.name} className="bg-muted text-muted-foreground">
                  {s.name}
                  {s.verified && <CheckCircle2 className="ml-1 h-3 w-3 text-success" />}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Reviews {reviews ? `· ${reviews.average} ★ (${reviews.count})` : ''}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {reviews && reviews.reviews.length === 0 && (
              <p className="text-sm text-muted-foreground">No reviews yet.</p>
            )}
            {reviews?.reviews.map((r) => (
              <div key={r.id} className="rounded-lg border border-border p-3">
                <div className="flex items-center gap-0.5 text-warning">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className={cn('h-4 w-4', i < r.rating ? 'fill-current' : 'text-muted')} />
                  ))}
                </div>
                {r.comment && <p className="mt-1.5 text-sm">{r.comment}</p>}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <aside className="space-y-6">
        {trust && <TrustScoreCard trust={trust} />}
        {profile.portfolio.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Portfolio</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-2">
              {profile.portfolio.map((p, i) => (
                <div
                  key={i}
                  className="grid aspect-square place-items-center rounded-md bg-muted p-2 text-center text-xs text-muted-foreground"
                >
                  {p.caption ?? p.mediaKey}
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </aside>
    </div>
  );
}
