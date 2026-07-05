# 06 — Folder Structure

**Monorepo** with pnpm workspaces + Turborepo. Shared TypeScript (types, Zod contracts, config, UI) lives in `packages/` and is consumed by both `apps/api` and `apps/web`, so the wire contract can't drift. Flutter is its own app in the repo but has an independent toolchain.

```
skillpass/
├── apps/
│   ├── api/                      # NestJS modular monolith
│   ├── web/                      # Next.js 15 (App Router)
│   └── mobile/                   # Flutter
├── packages/
│   ├── contracts/                # Zod schemas + inferred TS types (source of truth for API I/O)
│   ├── config/                   # shared tsconfig, eslint, prettier
│   ├── ui/                       # shared shadcn/ui components (web)
│   └── logger/                   # pino wrapper
├── prisma/
│   ├── schema.prisma             # THE database (docs/02)
│   ├── migrations/
│   └── seed.ts
├── docker/                       # Dockerfiles, docker-compose.dev.yml (postgres, redis)
├── .github/workflows/            # CI/CD (GitHub Actions → Coolify/Hetzner)
├── docs/                         # this documentation
├── turbo.json
├── pnpm-workspace.yaml
└── package.json
```

## apps/api — NestJS (Clean Architecture per module)

```
apps/api/src/
├── main.ts                       # bootstrap: pino, helmet, versioning, swagger, global pipes/guards/filters
├── app.module.ts                 # composition root: imports every feature module
│
├── common/                       # cross-cutting (NOT business logic)
│   ├── auth/                     # JwtAuthGuard, RolesGuard, @Roles, @Public, @CurrentUser
│   ├── validation/               # ZodValidationPipe
│   ├── errors/                   # ProblemDetails filter, domain-error mapping
│   ├── pagination/               # PageQuery dto, page envelope helpers
│   ├── caching/                  # cache-aside helpers, cache keys
│   ├── idempotency/              # Idempotency-Key interceptor
│   ├── events/                   # in-proc EventBus + Outbox publisher
│   └── interceptors/             # logging, correlation-id, timeout
│
├── infra/                        # shared infrastructure adapters
│   ├── prisma/                   # PrismaService, PrismaModule
│   ├── redis/                    # RedisModule (cache, throttler store, socket.io adapter)
│   ├── queue/                    # BullMQ setup, OutboxDrainProcessor
│   ├── storage/                  # R2 StorageProvider (S3 client)
│   ├── payments/                 # RazorpayGateway (PaymentGateway impl)
│   ├── geo/                      # GoogleGeoProvider (GeoProvider impl)
│   ├── ai/                       # Claude/OpenAI AiProvider impls
│   └── notifications/            # FCM / SMS / WhatsApp channel impls
│
└── modules/                      # bounded contexts — each self-contained
    ├── auth/
    │   ├── auth.module.ts
    │   ├── api/                  # controllers + DTOs (Zod)
    │   │   ├── auth.controller.ts
    │   │   └── dto/
    │   ├── application/          # use-case services
    │   │   ├── request-otp.service.ts
    │   │   ├── verify-otp.service.ts
    │   │   ├── google-login.service.ts
    │   │   ├── refresh-token.service.ts
    │   │   └── ports/            # OtpService, TokenService, GoogleValidator interfaces
    │   ├── domain/               # entities/value objects/rules (User, RefreshToken)
    │   └── infrastructure/       # UserRepository (Prisma), OtpService (Redis), TokenService (jwt)
    │
    ├── workers/                  # onboarding, KYC, portfolio, pricing, availability, public profile
    ├── customers/
    ├── catalog/
    ├── search/
    ├── bookings/                 # state machine lives in domain/booking.aggregate.ts
    ├── trust/                    # engine + BullMQ TrustProcessor (docs/05)
    ├── payments/
    ├── wallet/
    ├── reviews/
    ├── warranty/
    ├── notifications/
    ├── chat/                     # Socket.io gateway
    ├── media/
    ├── society/
    ├── admin/
    └── ai/
```

**Module contract (every module follows the same shape):**
- `api/` — controllers + Zod DTOs, Swagger-decorated. Thin: validate → call application service → map result.
- `application/` — use-case services (one per command/query), orchestration, transactions. Depends on `ports/` interfaces only.
- `domain/` — entities, value objects, invariants, the state machine. Zero framework/Prisma imports.
- `infrastructure/` — Prisma repositories + external adapters implementing `ports/`.

**Boundary enforcement:** an ESLint rule + dependency-cruiser config forbids `modules/X` from importing `modules/Y/infrastructure`. Cross-module communication only via the event bus or a published contract in `packages/contracts`.

## apps/web — Next.js 15 (App Router)

```
apps/web/src/
├── app/
│   ├── (marketing)/              # public: landing, /w/[slug] public profile
│   ├── (auth)/                   # login, otp
│   ├── (customer)/               # search, worker/[id], bookings, booking/[id], favourites
│   ├── (worker)/                 # dashboard, jobs, profile, analytics, crm, wallet
│   ├── (admin)/                  # approvals, disputes, catalog, reports
│   └── api/                      # route handlers / BFF proxy if needed
├── components/                   # feature components (compose packages/ui)
├── features/                     # feature slices: hooks (React Query), api clients, schemas
├── lib/                          # api client (typed from packages/contracts), auth, query client
└── styles/
```
Data fetching via **React Query**; forms via **React Hook Form + Zod** (schemas imported from `packages/contracts`). Dark mode + responsive (design system inspired by Airbnb/Linear/Stripe — [wireframes doc, next]).

## apps/mobile — Flutter

```
apps/mobile/lib/
├── main.dart
├── core/                         # dio api client, auth interceptor, theme, router (go_router)
├── features/                     # auth, search, booking, tracking, chat, worker_dashboard
│   └── <feature>/                # data / domain / presentation (feature-first + clean layers)
└── shared/                       # widgets, utils
```

## Build/run essentials

- `docker/docker-compose.dev.yml` — Postgres 16 + Redis for local dev (one `pnpm dev` spins API+web against it).
- `turbo.json` — pipelines: `build`, `lint`, `typecheck`, `test`, `dev`.
- CI runs `typecheck → lint → test → prisma migrate diff → docker build`; CD deploys images to Coolify on Hetzner with a gated `prisma migrate deploy` step.
