# 05 — Trust Score Engine

Everything else on SkillPass is a commodity. **This is not.** The Trust Score is why a worker builds their business here and why a customer trusts a stranger in their home. It is the signal that makes worker-owned reputation *portable*. It gets first-class engineering.

## 1. Design principles

1. **Event-driven** — reacts to what actually happens (jobs, reviews, cancellations, KYC, warranty), not a nightly batch guess.
2. **Immutable & auditable** — every recomputation writes a `TrustScoreSnapshot` we keep forever. We can always answer "why was my score 82 on that date?"
3. **Versioned** — the formula evolves `v1 → v2` without invalidating history; each snapshot records its `modelVersion`.
4. **Explainable** — the worker sees the exact factor breakdown and *how to improve*. A black-box score destroys trust; a transparent one builds it.
5. **Manipulation-resistant** — cheap-to-fake signals are down-weighted and cross-checked by the fraud engine.
6. **Portable** — a snapshot can be exported as a signed, verifiable credential so reputation provably follows the worker. This is the long-term wedge and the basis for trust-backed fintech.

## 2. Factor model (v1)

Score ∈ [0,100], a weighted sum of normalized factors (weights sum to 1.0). Maps to `TrustBand` (NEW / BRONZE / SILVER / GOLD / PLATINUM).

| Factor | Signal | Weight | Notes |
|--------|--------|-------:|-------|
| Identity & Verification | KYC level (Aadhaar/PAN/Police/Skill) | 0.18 | Step function; police-verified is a big unlock |
| Average Rating | Bayesian-smoothed mean of published reviews | 0.16 | Prior stops a 1-review 5.0 beating a 200-review 4.8 |
| Jobs Completed | Volume, log-scaled + capped | 0.10 | Experience, diminishing returns |
| On-Time % | Arrived by ETA (from JobEvents) | 0.10 | |
| Cancellation Rate | Worker cancels / accepted | 0.10 | **Negative** |
| Repeat Customers | Distinct customers with ≥2 bookings | 0.08 | Hard to fake, high signal — core to the ownership thesis |
| Warranty Claim Rate | Claims / warrantied jobs | 0.08 | **Negative**; quality |
| Response Time | Median accept latency | 0.06 | |
| Complaint / Dispute History | Upheld disputes | 0.06 | **Negative** |
| Portfolio & Photo Completeness | Before/after present, geo-consistent | 0.04 | Professionalism + anti-fraud |
| Tenure | Time active | 0.04 | |

**Bayesian rating:** `adj = (C·m + Σr) / (C + n)`, platform mean `m ≈ 4.3`, prior `C ≈ 10`. New workers regress to the mean, not to the top.
**Recency:** rating & cancellation use exponential time-decay — recover from a bad month, can't coast on an old streak forever.

## 3. Computation flow (NestJS + BullMQ)

```
Domain events (emitted by bookings/reviews/warranty/workers modules)
   │  BookingCompleted · ReviewPublished · CancellationRecorded
   │  KycVerified · WarrantyClaimResolved · DisputeUpheld
   ▼
Transactional Outbox ──▶ BullMQ "trust-recompute" queue ──▶ TrustProcessor
   1. Load worker's incremental factor aggregates (counters/decayed sums)
   2. Normalize each factor to [0,1]
   3. Apply model vN weights + recency decay
   4. Compute score + per-factor contribution
   5. Insert TrustScoreSnapshot (+ TrustFactorValue[]); flip isCurrent
   6. Evaluate badge rules → award/revoke WorkerBadge
   7. Emit TrustScoreChanged → notify worker, bust caches (public profile, search)
```

- **Incremental, not full-scan:** per-worker running aggregates make each recompute ~O(1) — cheap enough to run on every triggering event via the queue.
- **Nightly safety net:** a scheduled BullMQ job recomputes everyone under the latest model version (applies time-decay to inactive workers, catches drift).
- **Cold start:** a new worker starts from a transparent baseline derived purely from verification level — `NEW` is a badge, not a hidden penalty.

## 4. Explainability API

`GET /workers/{id}/trust`:
```json
{
  "score": 82.4, "band": "GOLD", "modelVersion": "v1",
  "computedAt": "2026-07-04T09:00:00Z",
  "factors": [
    { "factor":"AverageRating","value":4.82,"weight":0.16,"contribution":15.1,
      "explanation":"Based on 214 reviews, smoothed." },
    { "factor":"CancellationRate","value":0.03,"weight":0.10,"contribution":9.4,
      "explanation":"3% cancellations — better than 91% of workers." }
  ],
  "nextBadge": { "code":"1000_JOBS", "progress":0.87 }
}
```
The worker dashboard renders this as coaching ("here's how to gain 4 points"), not a verdict. This is also the data source for the **AI Business Coach**.

## 5. Badges (declarative, live)

Evaluated after each recompute; **revocable** if criteria lapse:
- `GOLD` — score ≥ 80 & ≥ 100 jobs & police-verified
- `VERIFIED_EXPERT` — skill-verified & ≥ 50 jobs in that skill
- `FAST_RESPONSE` — median accept < 2 min over 30 days
- `EMERGENCY_EXPERT` — ≥ 25 completed emergency jobs, on-time ≥ 95%
- `CUSTOMER_FAVOURITE` — repeat-customer ratio threshold
- `1000_JOBS`, `5_YEAR_MEMBER` — milestones

## 6. Anti-gaming (with the AI fraud engine)

- Reviews only from **verified completed + paid** bookings.
- Duplicate-account / device-fingerprint links excluded from repeat-customer & rating factors.
- Location-spoof detection: job-photo geo vs worker GPS trail vs booking address.
- Score-farming bursts between colluding accounts are throttled and flagged for review.

## 7. Portability (designed now, shipped later)

The promise is "your reputation follows you." Concretely:
- A current snapshot serializes to a **W3C Verifiable Credential** signed by SkillPass; the worker holds a **DID**.
- A third party (a lender, a society, another platform) can **cryptographically verify** it without our API being online.
- Public passport at `/w/{slug}` + a verification endpoint turn SkillPass from an app into **reputation infrastructure** — and unlock trust-priced worker finance.

We don't build the VC/DID layer in MVP, but the immutable snapshot model, signing hook, and public slug exist from day one — so it's a feature, not a migration.

## 8. Why not a nightly SQL job

| Nightly `UPDATE` | This engine |
|------------------|-------------|
| One opaque number | Explainable factor breakdown |
| Loses history | Immutable, versioned snapshots |
| Can't evolve safely | Versioned models |
| Trivially gamed | Bayesian + fraud-linked + verified-only |
| Locked to our DB | Exportable, signable, portable |
