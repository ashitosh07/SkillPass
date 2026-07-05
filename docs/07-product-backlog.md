# 07 — Product Backlog

**Estimation:** Fibonacci points (1,2,3,5,8,13); epic rows are rolled-up ranges. Assumed velocity ~40 pts/sprint (5–7 eng). **MoSCoW:** 🟥 Must (MVP) · 🟧 Should · 🟨 Could · ⬜ Later.

Scope note: estimates below are **backend + Next.js web**. **Flutter mobile** is a parallel track (Phase 2+), sized separately when we commit to it.

---

## Epic map & priorities

| # | Epic | Phase | Priority | Est (pts) |
|---|------|-------|----------|----------:|
| E0 | Platform Foundation & DevEx | 1 | 🟥 | 55 |
| E1 | Identity & Access (`auth`) | 1 | 🟥 | 55 |
| E2 | Worker Onboarding & Public Profile | 1 | 🟥 | 85 |
| E3 | Customer Experience | 1 | 🟥 | 40 |
| E4 | Catalog & Pricing | 1 | 🟥 | 30 |
| E5 | Discovery & Search (nearby, filters, compare) | 1 | 🟥 | 60 |
| E6 | Booking & Job Lifecycle | 1 | 🟥 | 90 |
| E7 | Payments, Wallet & Invoices | 1 | 🟥 | 80 |
| E8 | Reviews & Ratings | 1 | 🟥 | 30 |
| E9 | Trust & Reputation Engine | 1 | 🟥 | 65 |
| E10 | Notifications & Comms | 1 | 🟥 | 45 |
| E11 | Admin, Support & Moderation | 1 | 🟧 | 55 |
| E12 | Worker CRM & Analytics *(ownership differentiator)* | 2 | 🟧 | 65 |
| E13 | Live Tracking & Maps | 2 | 🟧 | 50 |
| E14 | Emergency & Safety | 2 | 🟧 | 45 |
| E15 | Warranty & Claims | 2 | 🟧 | 40 |
| E16 | Chat & Media | 2 | 🟨 | 50 |
| E17 | Favourites, Rebook, Coupons & Referrals | 2 | 🟨 | 45 |
| E18 | AI Services (matching/pricing/quote/invoice/fraud/coach/assistant/review) | 2/3 | 🟨 | 130 |
| E19 | Apartment Society | 3 | 🟨 | 70 |
| E20 | Analytics & Reporting (platform) | 3 | 🟧 | 55 |
| E21 | Flutter Mobile App | 2/3 | 🟧 | 160 |

**MVP = E0–E11** ≈ **690 pts** → with team parallelism, a launchable single-city web pilot in **~12–16 weeks**.

---

## MVP sprint plan

| Sprint | Focus |
|--------|-------|
| S0 | E0: monorepo, Prisma+Postgres, Redis, BullMQ, CI/CD (Coolify/Hetzner), auth scaffolding, observability, health |
| S1 | E1 auth (OTP + Google, JWT rotation, RBAC), E4 catalog seed |
| S2 | E2 worker onboarding + KYC + public profile |
| S3 | E3 customer + E5 search/nearby + filters |
| S4 | E6 booking create/accept + job lifecycle (OTP start, photos) |
| S5 | E6 completion/approval + E7 payments (Razorpay escrow, invoice) |
| S6 | E7 payouts/wallet + E8 reviews |
| S7 | E9 Trust v1 + badges + E10 notifications |
| S8 | E11 admin approvals/moderation, hardening, UAT, load test, pilot readiness |

---

## Feature breakdown (MVP epics)

**E0 — Platform Foundation**
F0.1 Monorepo (pnpm+turbo) · F0.2 Prisma+Postgres+migrations · F0.3 Redis+BullMQ+Outbox · F0.4 Cross-cutting (pino, ProblemDetails, Zod pipe, guards, pagination) · F0.5 CI/CD (GitHub Actions→Coolify) · F0.6 Health/observability · F0.7 dep-boundary lint.

**E1 — Identity & Access**
F1.1 Phone OTP register/login · F1.2 Google login · F1.3 JWT + refresh rotation · F1.4 RBAC (guards/roles/multi-role) · F1.5 Consent capture (DPDP).

**E2 — Worker Onboarding & Public Profile**
F2.1 Registration wizard · F2.2 KYC (Aadhaar/PAN masked, provider) · F2.3 Skill verification · F2.4 Portfolio (R2 media) · F2.5 Pricing + service radius · F2.6 Availability/calendar · F2.7 Languages/certificates · F2.8 **Public profile + shareable slug / digital business card**.

**E3 — Customer Experience**
F3.1 Profile · F3.2 Address book (geocoded) · F3.3 Favourites · F3.4 Booking history.

**E4 — Catalog & Pricing**
F4.1 Category/skill/service taxonomy + admin CRUD · F4.2 City rate cards (rules pricing v1).

**E5 — Discovery & Search**
F5.1 Nearby (Redis GEO) · F5.2 Filters (category/distance/price/rating/trust/availability/language) · F5.3 Ranking (Trust-weighted) · F5.4 Compare workers · F5.5 Worker card + result caching.

**E6 — Booking & Job Lifecycle**
F6.1 Create booking · F6.2 Match + accept/reject · F6.3 OTP start · F6.4 Before/after photos · F6.5 Progress → approval · F6.6 Cancellation/no-show · F6.7 Status timeline + events.

**E7 — Payments, Wallet & Invoices**
F7.1 Razorpay order/capture/webhook · F7.2 Escrow hold→release (Route/nodal) · F7.3 Invoice (PDF+GST) · F7.4 Payout + wallet ledger · F7.5 Refunds · F7.6 Cash reconciliation.

**E8 — Reviews & Ratings**
F8.1 Post-completion review (verified only) · F8.2 Rating aggregation · F8.3 Moderation queue.

**E9 — Trust & Reputation Engine**
F9.1 Factor aggregation from events · F9.2 Score compute (v1, snapshots) · F9.3 Explainability API + worker dashboard · F9.4 Badge rules · F9.5 Public profile score display.

**E10 — Notifications**
F10.1 Channel abstraction + adapters (FCM, SMS) · F10.2 Templates + preferences · F10.3 Event-driven triggers (booking lifecycle) · F10.4 In-app notification center.

**E11 — Admin (minimal)**
F11.1 Worker approval queue · F11.2 Review/dispute moderation · F11.3 Audit log viewer · F11.4 Catalog & rate-card management.

---

## Worked decomposition — F6.3 (OTP Job Start)

Shows the Story → Task → estimate format the full Jira CSV will follow for **every** feature.

### Story S6.3.1 — *As a customer, I get a start-OTP so only my assigned worker can begin the job*
**Acceptance (Gherkin):**
```
Given a booking in status ARRIVED
When the worker requests to start the job
Then a 4-digit OTP is generated
And sent to the customer via SMS + in-app
And it is single-use and expires in 15 minutes
And the booking cannot move to STARTED without a valid OTP
```
| Task | Est |
|------|----:|
| `OtpService.issueJobStartOtp` — 4-digit, store hash in Redis (TTL 15m, attempt counter) | 2 |
| `RequestStartOtp` use-case (guard status = ARRIVED) | 2 |
| Emit `StartOtpRequested` → notifications (SMS + in-app) | 1 |
| `VerifyStartOtp` use-case — validate, lockout after 3 tries, transition→STARTED, write JobEvent | 3 |
| Controller + Zod DTO + ProblemDetails + idempotency | 1 |
| Unit tests (guards, expiry, lockout) + e2e (supertest) | 3 |
| **Story total** | **12** |

### Story S6.3.2 — *As a worker, I enter the customer's OTP to start and unlock before-photo capture*
| Task | Est |
|------|----:|
| Worker "Start job" screen + OTP entry (web) | 3 |
| Wire to `VerifyStartOtp`; on success unlock before-photo upload | 2 |
| Error states (expired/invalid/locked) | 1 |
| Component tests | 2 |
| **Story total** | **8** |

---

## Full Jira backlog (step 8) — generation plan

Each feature expands into 1–4 stories × 3–8 tasks, following the F6.3 template. That's **~200–240 tickets** for MVP (E0–E11). Deliverable: a **Jira-importable CSV** —
`Issue Type, Epic Link, Summary, Description, Acceptance Criteria, Story Points, Priority, Labels, Component`.

I've intentionally not dumped all ~220 tickets here — they're high-volume, low-judgment output best generated **once the design above is signed off**, so we don't regenerate them after an architecture change. Say the word and I generate the CSV.

## MVP prioritization rationale (step 13)

The MVP is the smallest set that proves **both** the core loop (search→book→verified job→pay→review) **and** the differentiator (worker-owned public profile + portable Trust Score). Everything cut for later — AI, society, warranty, chat, CRM analytics, mobile — is additive, not foundational. We do not block launch on any of it.
