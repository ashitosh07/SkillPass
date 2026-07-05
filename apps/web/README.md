# @skillpass/web

The SkillPass web app — **Next.js 15** (App Router) · TypeScript · Tailwind · shadcn-style UI · React Query · dark mode. Typed against the NestJS API.

## Run

```bash
# 1. backend must be running first (see apps/api/README.md) on :4000
# 2. from the repo root:
pnpm install
cd apps/web
cp .env.example .env.local          # NEXT_PUBLIC_API_BASE=http://localhost:4000/api/v1
pnpm dev                            # http://localhost:3005
```

`pnpm build` runs a full typecheck + production build.

## Pages

| Route | Auth | What |
|-------|------|------|
| `/` | public | Landing + search (category chips, sort by trust / distance / price, "available now") |
| `/w/[slug]` | public | Worker profile / digital business card — Trust Score ring, badges, skills, reviews, portfolio |
| `/login` | public | Phone-OTP sign in (2-step) |
| `/book/[workerId]` | customer | Create a booking (service + address) → redirects to its detail page |
| `/bookings` | customer | My bookings list → links to detail page (`?role=customer`) |
| `/dashboard` | worker | Assigned jobs → links to detail page (`?role=worker`) |
| `/bookings/[id]?role=customer\|worker` | participant | **Full lifecycle detail page** — timeline, role-specific action panels (accept/reject/enroute/arrive/OTP start/photos/complete for workers; approve/dispute/cancel for customers), payment (escrow intent→capture via the dev gateway), invoice, and review submission |

## Notes

- Auth: JWT access token in memory + refresh token in `localStorage`, with transparent refresh-on-401 in `lib/api.ts`. (For production, move to httpOnly cookies.)
- Search defaults to Pune coordinates (matching the seed data); a production build would use the browser geolocation API.
- Data types live in `src/lib/types.ts` — the intended future home is a shared `packages/contracts` consumed by both API and web.
- `GET /bookings` now returns a paginated `Page<BookingView>` envelope (`{ items, page, pageSize, total, totalPages }`), not a bare array — `useMyBookings` (`lib/hooks.ts`) and both list pages (`/bookings`, `/dashboard`) already read `data.items`.
- `next.config.mjs` only sets `output: 'standalone'` when `DOCKER_BUILD=1` (set by `apps/web/Dockerfile`) — local `pnpm build`/`pnpm dev` stay on the default output, since standalone's file-tracing symlink step fails on Windows outside a container.

## Production image

```bash
# from the repo root (build context must be the workspace root)
docker build -f apps/web/Dockerfile -t skillpass-web --build-arg NEXT_PUBLIC_API_BASE=http://localhost:4000/api/v1 .
docker run -p 3005:3005 skillpass-web
```
