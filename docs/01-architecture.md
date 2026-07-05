# 01 — Architecture & Decision Records

## 1. Shape of the system

- **Modular Monolith** (your call, and the right one) — a single NestJS deployable partitioned into **feature modules** with hard boundaries, plus a separate **worker process** for background jobs (BullMQ). Extract to services only when a module earns it.
- **Clean layering inside each module:** `api (controllers) → application (services/use-cases, DTOs) → domain (entities, rules) → infrastructure (Prisma repositories, adapters)`.
- **Repository pattern** over Prisma so domain/application never sees Prisma types directly (swap/mokable, keeps modules decoupled).
- **Monorepo** (pnpm workspaces + Turborepo): `apps/api` (NestJS), `apps/web` (Next.js), `apps/mobile` (Flutter), `packages/*` (shared TS types, config, ui). Full tree in [docs/06](./06-folder-structure.md).

```
┌────────────────────────────────────────────────────────────┐
│                     apps/web (Next.js 15)                   │
│                     apps/mobile (Flutter)                   │
└───────────────┬───────────────────────────┬────────────────┘
                │ REST + WS (Socket.io)      │
┌───────────────▼───────────────────────────▼────────────────┐
│                      apps/api (NestJS)                      │
│  Guards(JWT/RBAC) · Zod/DTO validation · Rate limit · Cache │
│                                                             │
│  Feature modules (bounded contexts):                        │
│  auth · users · workers · customers · catalog · search ·    │
│  bookings · trust · payments · wallet · reviews · warranty ·│
│  notifications · chat · media · society · admin · ai        │
│                                                             │
│  Cross-cutting: EventBus (in-proc) → BullMQ (durable jobs)  │
└───────┬───────────────┬───────────────┬────────────────────┘
        │               │               │
   ┌────▼────┐    ┌──────▼──────┐   ┌────▼─────┐   ┌──────────┐
   │Postgres │    │    Redis    │   │ BullMQ   │   │Cloudflare│
   │(Prisma) │    │cache/pubsub │   │ worker   │   │    R2    │
   └─────────┘    └─────────────┘   └──────────┘   └──────────┘
```

## 2. Bounded contexts (NestJS modules)

| Module | Owns |
|--------|------|
| `auth` | JWT, refresh rotation, phone OTP, Google login, RBAC, sessions, consent |
| `users` | Base user + role membership |
| `workers` | Onboarding, KYC, skills, portfolio, pricing, radius, availability, public profile |
| `customers` | Customer profile, addresses, favourites |
| `catalog` | Categories, skills, services, rate cards |
| `search` | Discovery: nearby + filters + ranking (Postgres + Redis geo) |
| `bookings` | Booking lifecycle state machine, OTP, photos, tracking |
| `trust` | Trust Score engine, badges, factor aggregation |
| `payments` | Razorpay, escrow, invoices, refunds |
| `wallet` | Worker wallet ledger + payouts |
| `reviews` | Ratings, reviews, moderation |
| `warranty` | Warranty policies + claims |
| `notifications` | Push/SMS/email/WhatsApp dispatch, templates, preferences |
| `chat` | Conversations, messages, presence (Socket.io) |
| `media` | R2 upload, signed URLs, image/video metadata |
| `society` | Societies, residents, vendor lists, notices, complaints |
| `admin` | Approvals, disputes, fraud, audit, coupons, reports |
| `ai` | Matching, pricing, quotes, invoices, fraud, coach, assistant, review analysis |

**Boundary rule:** a module never imports another module's Prisma repositories. Cross-module reactions go through the **event bus** (in-process for sync, **BullMQ** for durable/async). Shared contracts live in `packages/contracts`.

---

## Architecture Decision Records

### ADR-001 — Modular Monolith, not microservices
**Decision:** One NestJS app + one BullMQ worker process; modules with enforced boundaries. **Why:** pre-PMF, microservices add distributed-systems cost for zero product value. We keep prod-grade ops (observability, CI/CD, Docker) without the tax. **Extraction order when scale demands:** `notifications → payments → ai → search`. Boundaries + event bus make extraction a re-host, not a rewrite.

### ADR-002 — One primary provider per capability, behind an interface
| Capability | Primary | Interface | Later |
|-----------|---------|-----------|-------|
| Payments | **Razorpay** (UPI, PA/route) | `PaymentGateway` | Stripe (intl) |
| Maps/Geo | **Google Maps** | `GeoProvider` | — |
| LLM | **Claude / OpenAI** | `AiProvider` | Gemini |
| Push | **Firebase (FCM)** | `NotificationChannel` | — |
| SMS/WhatsApp | **BSP (Gupshup/Twilio)** | `NotificationChannel` | — |
| Object storage | **Cloudflare R2** (S3 API) | `StorageProvider` | — |
| Masked calling | **Exotel** | `MaskedCallProvider` | Twilio |

Swapping a provider = one adapter + config, never a project.

### ADR-003 — Trust Score is an event-driven, versioned, explainable engine
Not a nightly SQL job. It consumes domain events (booking completed, review posted, cancellation, KYC verified, warranty resolved), writes immutable **versioned snapshots** with a full **factor breakdown**, is **explainable** to the worker, and is designed to be **portable**. Full spec: [docs/05](./05-trust-score-engine.md). This is the moat — it gets real engineering.

### ADR-004 — India compliance is a launch blocker (not Phase 3)
1. **Never store raw Aadhaar.** Aadhaar Act + DPDP Act 2023. Verify via an authorized KYC provider / DigiLocker; store only status + reference token + masked value (last 4). Raw identifiers, if ever handled, are field-encrypted + access-audited. PAN via authorized API → status + masked only.
2. **Money movement is RBI-regulated.** We do **not** hold customer funds in our own account. Use **Razorpay Route / nodal-escrow** so capture→hold→release-to-worker is compliant. "Escrow" = authorize + hold via the PA partner until job approval, then release minus commission.
3. **PII & safety:** masked phone via proxy calling; PII encrypted at rest; audit log on every sensitive access; **data residency in India**.
4. **DPDP:** explicit consent capture (`ConsentRecord`), purpose limitation, data-subject access/erase via soft-delete + crypto-shred.

### ADR-005 — AI ships rules-first, LLM-second
Every AI feature has a deterministic v1 and an LLM v2 behind the same `AiProvider` interface. Booking never depends on model latency/cost/hallucination. (matching = filter+rank by Trust Score; pricing = rate-card × complexity; fraud = heuristics; quotes/invoices = templates; coach = rules → LLM.)

### ADR-006 — Auth: NestJS + Passport, our own tokens
Own the user store (Prisma). **Phone OTP** primary (India), **Google** OAuth, **JWT access + rotating refresh tokens** (refresh stored hashed). RBAC via Nest guards + `@Roles()` decorator + policy checks. Multi-role users (a worker is also a customer). OTP + rate-limit counters in Redis (TTL), never a hot SQL table.

### ADR-007 — Data & messaging
- **PostgreSQL + Prisma** — transactional core. Postgres `earthdistance`/PostGIS-lite or lat/lng + Redis geo sets for nearby search.
- **Redis** — cache, OTP, rate limiting, Socket.io adapter, geo candidate sets, distributed locks.
- **BullMQ** — durable/async/scheduled jobs (payout settlement, trust recompute, reminders, report gen, media processing). **Transactional Outbox** table drains to BullMQ so we never lose an event on crash.
- **Socket.io** — live tracking, chat, realtime notifications (Redis adapter for horizontal scale).
- **Cloudflare R2** — media/documents; DB stores only keys + signed-URL metadata.

### ADR-008 — Deployment: Docker → Coolify on Hetzner, GitHub Actions
- **CI (GitHub Actions):** typecheck → lint → unit tests → integration tests (Postgres+Redis service containers / Testcontainers) → build Docker images → push.
- **CD:** Coolify on Hetzner deploys images; **Prisma migrations run as a gated deploy step**, never auto-migrate on boot in prod.
- **Envs:** dev → staging → prod. Secrets in Coolify/host secret store, never in the repo.
- Rationale: Hetzner+Coolify gives near-cloud DX at a fraction of hyperscaler cost — correct for a capital-efficient pre-PMF startup; portable to a managed cloud later since everything is Docker.

## 3. Cross-cutting concerns (applied uniformly)

- **Validation:** `zod` schemas (shared with the web app via `packages/contracts`) + Nest `ZodValidationPipe`; DTOs derived from Zod. Errors as RFC-7807 problem+json.
- **AuthN/Z:** global `JwtAuthGuard` + `RolesGuard`; `@Public()` opt-out; ownership checks in services.
- **Rate limiting:** `@nestjs/throttler` (Redis store) — strict on OTP/auth/payment endpoints.
- **Caching:** Redis cache-aside for read-heavy endpoints (catalog, public profiles, search pages) with explicit invalidation on writes.
- **Idempotency:** `Idempotency-Key` on payments, booking transitions, reviews — stored to dedupe.
- **Observability:** `nestjs-pino` structured logs w/ correlation id; OpenTelemetry traces + metrics; `/health/live` + `/health/ready` (Postgres, Redis, R2, gateway) via `@nestjs/terminus`.
- **Resilience:** timeouts + retry/circuit-breaker on every external call; outbox guarantees event delivery.
- **API docs:** `@nestjs/swagger` → OpenAPI at `/docs`. See [docs/04](./04-api-design.md).

## 4. Evolution path (monolith → services)

Because modules share no tables and communicate via events/contracts, extraction is "give it its own DB + process." Triggers: independent scale, independent deploy cadence, a dedicated team, or a compliance boundary. First out: `notifications`, then `payments`, then `ai`.
