# @skillpass/api

NestJS modular monolith — backend for SkillPass. First module implemented: **auth** (phone OTP + Google, JWT + rotating refresh tokens, RBAC, DPDP consent).

## Prerequisites

- Node 22+, pnpm 10+, Docker.

## Quickstart

```bash
# 1. from the repo root — install the workspace
pnpm install

# 2. start Postgres + Redis (ports 5544 / 6380 to avoid host conflicts)
docker compose -f docker-compose.dev.yml up -d

# 3. configure env
cd apps/api
cp .env.example .env            # defaults already match docker-compose

# 4. generate client, migrate, seed roles + catalog + a dev admin
pnpm prisma:generate
pnpm prisma:migrate             # applies migrations
pnpm db:seed                    # roles, Pune catalog/rate-cards, and a dev admin (phone +910000000000)

# 5. run
pnpm start:dev                  # http://localhost:4000  (Swagger at /docs)
```

## Test

```bash
pnpm test          # unit tests (no infra needed)
pnpm lint          # eslint (flat config, typescript-eslint)
pnpm build         # nest build → dist/main.js
```

From the repo root, `pnpm turbo run typecheck lint test build` runs the same pipeline as CI (`.github/workflows/ci.yml`) across both apps.

## Production image

```bash
# from the repo root (build context must be the workspace root)
docker build -f apps/api/Dockerfile -t skillpass-api .
docker run -p 4000:4000 --env-file apps/api/.env skillpass-api
```

Multi-stage, `node:22-alpine`. Migrations are a deliberate, explicit deploy step (`pnpm prisma:deploy`) — never auto-applied on container boot.

## Auth API (`/api/v1`)

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| POST | `/auth/otp/request` | public | Request a phone OTP (dev: code is logged) |
| POST | `/auth/otp/verify` | public | Verify OTP → sign in / register, returns tokens |
| POST | `/auth/google` | public | Sign in with a Google ID token |
| POST | `/auth/refresh` | public | Rotate a refresh token |
| POST | `/auth/logout` | public | Revoke a refresh token |
| GET | `/me` | bearer | Current user |
| POST | `/me/consent` | bearer | Record a DPDP consent decision |
| GET | `/health/live`,`/health/ready` | public | Liveness / readiness (Postgres + Redis) |

### Catalog API (`/api/v1`)

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | `/categories` | public | List categories (Redis-cached) |
| GET | `/categories/:slug/services` | public | Services in a category |
| GET | `/services/:id/estimate?city=` | public | Rules-based price estimate (v1) |
| POST | `/admin/catalog/{categories,skills,services,rate-cards}` | Admin | Manage the catalog |

### Workers API (`/api/v1`)

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| POST | `/workers/register` | bearer | Become a worker (grants Worker role, mints public slug) |
| GET | `/workers/me` | bearer | My worker profile |
| PATCH | `/workers/me` | bearer | Update bio, **hourly rate**, radius, languages, availability |
| POST | `/workers/me/kyc` | bearer | Submit KYC (stored **masked**, never raw) |
| GET | `/workers/me/kyc` | bearer | My KYC status (masked) |
| POST | `/workers/me/skills` | bearer | Add a skill |
| PUT | `/workers/me/availability` | bearer | Replace weekly availability |
| POST | `/workers/me/portfolio` | bearer | Add a portfolio item (R2 key) |
| GET | `/w/:slug` | public | Public digital business card (no PII) — 404s (not 403) until the worker is `APPROVED` |

### Customers API (`/api/v1`)

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | `/customers/me` | bearer | Get/lazily-create my customer profile |
| GET/POST | `/customers/me/addresses` | bearer | List / add addresses |
| DELETE | `/customers/me/addresses/:id` | bearer | Delete an address |
| PUT | `/customers/me/addresses/:id/default` | bearer | Set default address |
| GET | `/customers/me/favourites` | bearer | List favourite workers |
| PUT/DELETE | `/customers/me/favourites/:workerId` | bearer | Add / remove favourite |

### Search API (`/api/v1`)

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | `/search/workers?category=&lat=&lng=&radiusKm=&maxPrice=&availableNow=&language=&sort=` | public | Nearby workers (Haversine) with filters + pagination |

Only workers with `onboardingStatus = APPROVED` are ever returned — a worker awaiting review or rejected is invisible here even if they have a public slug.

### Bookings API (`/api/v1`)

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| POST | `/bookings` | customer | Create a booking for a chosen worker → `MATCHED` |
| GET | `/bookings?role=customer\|worker&page=&pageSize=` | bearer | My bookings, paginated |
| GET | `/bookings/:id` | participant | Booking detail + timeline |
| POST | `/bookings/:id/{accept,reject,enroute,arrive,complete}` | worker | Lifecycle transitions |
| POST | `/bookings/:id/start-otp/{request,verify}` | worker | OTP start handshake — hashed, TTL'd, attempt-locked (same mechanism as login OTP) |
| POST | `/bookings/:id/photos` | worker | Before/after photos |
| POST | `/bookings/:id/approve` | customer | Approve completed job → `COMPLETED` |
| POST | `/bookings/:id/cancel` | participant | Cancel |
| POST | `/bookings/:id/dispute` | participant | Raise a dispute for admin review → `DISPUTED` |

Lifecycle: `MATCHED → ACCEPTED → ENROUTE → ARRIVED → STARTED → AWAITING_APPROVAL → COMPLETED → PAID → REVIEWED` (server-enforced state machine; illegal jumps return `409`). From `AWAITING_APPROVAL`, a participant can dispute instead of approving; an admin then resolves it (see Admin API below). **Creating a booking requires the target worker's `onboardingStatus` be `APPROVED`** (`422 Booking.WorkerNotApproved` otherwise) — see Admin API.

Every lifecycle transition, payment capture, and review notifies the other party via the notifications module (in-app + push + SMS, respecting per-channel preferences).

### Payments API (`/api/v1`)

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| POST | `/bookings/:id/payment/intent` | customer | Authorize (escrow-hold) funds |
| POST | `/bookings/:id/payment/capture` | customer | Release after approval → invoice + wallet + payout, → `PAID` |
| GET | `/bookings/:id/invoice` | participant | Invoice |
| GET | `/workers/me/wallet` | worker | Wallet balance + ledger |
| GET | `/workers/me/payouts?page=&pageSize=` | worker | Payouts, paginated |

### Reviews API (`/api/v1`)

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| POST | `/bookings/:id/review` | customer | Review a completed booking (verified-only) → `REVIEWED` + trust recompute |
| GET | `/workers/:id/reviews` | public | Published reviews + rating summary |

### Trust API (`/api/v1`)

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | `/workers/:id/trust` | public | Explainable Trust Score: score, band, factor breakdown, badges |

Trust Score (v1) is recomputed on `BookingPaid` and `ReviewPublished`, snapshotted immutably, and **feeds search ranking** (`sort=trust`). Ratings are Bayesian-smoothed against the platform mean to resist gaming.

### Notifications API (`/api/v1`)

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | `/notifications?page=&pageSize=` | bearer | My in-app notification center |
| POST | `/notifications/:id/read` | bearer | Mark a notification read |
| GET | `/me/notification-preferences` | bearer | My per-channel preferences (default: all enabled) |
| PUT | `/me/notification-preferences` | bearer | Enable/disable a channel (`PUSH`\|`SMS`\|`EMAIL`\|`WHATSAPP`\|`IN_APP`) |

Every notification fans out to `IN_APP` (always — that row *is* the in-app center) plus any other enabled channel, each recorded as its own `Notification` row with its own delivery status. Dev channel adapters (`DevPushChannel`, `DevSmsChannel`) log instead of calling FCM/a BSP; swap them for real adapters behind the same `INotificationChannel` port. This is distinct from the auth module's own OTP delivery (`LoggingSmsSender`), which stays a separate, security-critical path.

### Admin API (`/api/v1`, requires the `Admin` role)

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/admin/workers?status=SUBMITTED&page=&pageSize=` | List workers by onboarding status, paginated |
| POST | `/admin/workers/:id/approve` | Approve → worker becomes bookable + publicly discoverable, notified |
| POST | `/admin/workers/:id/reject` | Reject → worker notified |
| GET | `/admin/disputes?page=&pageSize=` | List open (`DISPUTED`) bookings, paginated |
| POST | `/admin/bookings/:id/resolve-dispute` | `{ resolution: COMPLETE_AND_PAY \| CANCEL_AND_REFUND, note? }` → `COMPLETED`/`CANCELLED`, both parties notified |
| GET | `/admin/reviews?page=&pageSize=` | List all reviews for moderation |
| POST | `/admin/reviews/:id/hide` | Unpublish a review (fraud/abuse) |
| POST | `/admin/reviews/:id/restore` | Re-publish a hidden review |
| GET | `/admin/audit-logs?entityType=&entityId=` | Append-only log of every admin action |

A dev admin is seeded automatically (`pnpm db:seed`): sign in via OTP with phone `+910000000000` to reach these routes locally. Every admin action (`worker.approved`, `worker.rejected`, `dispute.resolved`, `review.hidden`, `review.restored`) writes an `AuditLog` row.

## Security

- `helmet()` + a `CORS_ORIGIN` allow-list (defaults to the local web app's dev origin) — no longer `enableCors()` reflecting any origin.
- Pino redacts `Authorization`/`Cookie`/`Set-Cookie` headers — never logged in plaintext.
- Both OTP mechanisms (login and booking start-OTP) are hashed, TTL'd, and attempt-locked via the shared `AttemptLimitedCodeService` (`src/infra/redis/attempt-limited-code.service.ts`).
- Search and public profiles only ever expose `APPROVED` workers — see the Search/Workers tables above.

## Layout (Clean Architecture per module)

```
src/
├── common/        guards (JWT/roles), Zod pipe, problem+json filter, decorators
├── config/        env validation (zod) + typed configuration
├── infra/         PrismaService, Redis provider
├── health/        liveness/readiness
└── modules/auth/
    ├── api/            controllers + Zod DTOs
    ├── application/    use-case services, ports (interfaces), issue-auth
    ├── domain/         role constants
    └── infrastructure/ Prisma repo, Redis OTP, JWT tokens, Google validator, dev SMS
```

## Notes / next

- Refresh tokens are stored as a **SHA-256 hex hash** (`src/common/crypto/hash.ts`); rotation revokes the old token (verified end-to-end).
- OTP secrets + per-phone rate limits live in Redis (TTL), never in SQL.
- Prisma `schema.prisma` grows per module toward `docs/02-database-design.md`; now covers auth, catalog, workers, customers, bookings, payments, reviews, trust, notifications, and admin/audit.
- Notification/trust triggers are currently **direct service calls** from bookings/payments/reviews (not yet the outbox/event-bus pattern from ADR-007) — the production upgrade path once volume warrants it.
- `customers`/`bookings`/`reviews`/`trust` read the `workerProfile` table directly from their own Prisma repositories instead of going through `WorkersModule`'s service — a known boundary leak, scheduled alongside a `packages/contracts` extraction, not yet done.
- Swap `DevPushChannel`/`DevSmsChannel` for real FCM/BSP adapters, and `DevPaymentGateway` for Razorpay, behind their existing ports — no application-layer changes needed.
- Still not built: real Razorpay/FCM adapters, `apps/mobile` (Flutter), an admin UI on the web app (the API is ready — see the Admin table above).
