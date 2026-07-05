# 00 — Product Requirements Document (PRD)

**Product:** SkillPass (working name) · **Doc owner:** CTO/PM · **Status:** v1 for sign-off · **Market:** India-first

---

## 1. Problem

Two broken sides of one market:

**Skilled workers are trapped.** Aggregator platforms (Urban Company et al.) own the customer relationship, dictate pricing, take 25–35% commission, and give the worker no portable identity. A plumber with 2,000 happy jobs can't take that reputation anywhere — it belongs to the platform. Workers are treated as interchangeable labour, not businesses.

**Customers can't build trust or continuity.** Finding a genuinely verified, skilled professional is guesswork. Even when a customer loves an electrician, the platform actively prevents a direct relationship, so every booking restarts from zero. There's no reliable, portable signal of *who is actually trustworthy*.

## 2. Vision

**SkillPass is the operating system for a skilled worker's business.** The worker owns their:
- **Identity** — a verified public profile + shareable digital business card
- **Pricing** — they set their rates and service radius
- **Portfolio & proof** — before/after work, videos, certificates
- **Reputation** — a portable Trust Score and reviews that *follow them*
- **Customers** — a real CRM: repeat customers, rebooking, direct relationships

For customers: **discover → compare → hire → rebook** verified professionals with confidence, live tracking, escrowed payments, warranty, and an AI assistant that helps describe the job and get a fair estimate.

**Mental model:** LinkedIn (identity/reputation) + Uber (dispatch/tracking) + Google Maps (discovery) + Stripe (payments) + an AI business partner.

## 3. Why now / why us

- Smartphone + UPI penetration makes cash-free, trackable local services viable at scale.
- Post-aggregator worker frustration is high; a **worker-ownership** model is a wedge incumbents can't copy without cannibalizing their take rate.
- AI now makes solo workers look enterprise-grade (auto quotes, invoices, business coaching) — a genuine leveler.

## 4. Goals & non-goals

**Goals (first 12 months)**
1. Prove the core loop in one city: search → book → verified job → pay → review → trust update.
2. Make the **worker-ownership** promise real: public profile, worker-set pricing, worker CRM, portable Trust Score.
3. Reach a **repeat-booking rate** materially above aggregator benchmarks (the ownership thesis's proof).
4. Keep take rate meaningfully below incumbents while staying unit-economic positive.

**Non-goals (explicitly out, for now)**
- Nationwide launch (single-city pilot first).
- Owning inventory/materials supply chain.
- Full-time employment of workers (they are independent businesses — by design).
- Building our own maps/payments/LLMs (integrate best-in-class behind interfaces).

## 5. Personas

| Persona | Who | Primary jobs-to-be-done |
|---------|-----|------------------------|
| **Customer** | Urban household / tenant / SME | Find a trustworthy pro fast; track & pay safely; rebook the ones I like |
| **Worker** | Electrician, plumber, tutor, beautician… | Get discovered, win jobs, own my customers, grow my business, get paid |
| **Apartment Society** | RWA / facility manager | A vetted vendor list for residents; manage complaints & community recs |
| **Admin** | SkillPass ops | Approve workers, resolve disputes, detect fraud, manage catalog & payouts |
| **Support** | SkillPass CX | Handle tickets, mediate bookings, assist KYC |

## 6. Key user journeys

**6.1 Customer — discover to rebook**
Search/nearby → filter (category, distance, price, rating, Trust Score, availability, language) → compare profiles → book (or emergency) → worker accepts → live track → **OTP start** → before photos → progress → after photos → approve → pay (escrow release) → invoice → review → (add to favourites) → **one-tap rebook** later.

**6.2 Worker — onboard to paid**
Register → KYC (identity + skill) → build profile (photo, skills, hourly rate, service radius, portfolio, languages, certificates) → admin approval → set availability/calendar → receive job → accept → navigate → OTP → do work + photos → mark complete → customer approves → payout to wallet → analytics + CRM updated → Trust Score recalculated.

**6.3 Society — vetted vendors**
Society admin onboards → invites residents → curates a verified-worker vendor list → residents book from it → complaints & community recommendations tracked.

## 7. Functional requirements (by persona)

### Customer
Register/login (phone OTP, Google) · profile · address book · **search & nearby** with filters (category, distance, price, rating, Trust Score, availability, language) · compare workers · book · **emergency booking** · live tracking · chat (masked) · image/video upload · online payments (UPI/card/netbanking/wallet) · invoices · booking history · favourite workers · **rebook** · warranty claims · notifications · AI customer assistant.

### Worker
Registration · **KYC** (identity + skill verification) · portfolio (photos/videos) · **hourly pricing** · service radius · availability & calendar · accept/reject jobs · navigation · **wallet & payouts** · invoices · **analytics & business insights** · **customer CRM** (repeat customers) · **Trust Score** · **digital business card / public profile / shareable URL** · training certificates.

### Apartment Society
Resident management · verified worker (vendor) list · community recommendations · complaint management · notices · analytics.

### Admin
Dashboard · worker approval · user management · booking management · disputes · payments/payouts · fraud detection · analytics · audit logs · coupons · reports.

### AI (each ships **rules-first v1**, LLM v2 — see [ADR-005](./01-architecture.md))
Worker matching · price estimation · route optimization · quote generator · invoice generator · fraud detection · **business coach** · customer assistant · review analysis.

## 8. The Trust System (product's core signal)

Every worker has a continuously-evolving **Trust Score** derived from: identity verification, jobs completed, reviews, response time, repeat customers, experience, portfolio quality, certificates, complaint history, cancellation rate, warranty claims. It is **explainable** (the worker sees how to improve) and designed to be **portable**. Full spec: [docs/05](./05-trust-score-engine.md).

## 9. Differentiation vs Urban Company (the moat)

| Dimension | Urban Company | **SkillPass** |
|-----------|---------------|---------------|
| Customer relationship | Platform owns it | **Worker owns it** (CRM, rebook, direct) |
| Pricing | Platform sets | **Worker sets** hourly rate |
| Reputation | Locked to platform | **Portable Trust Score** + public profile |
| Worker identity | Anonymous labour | **Digital business card**, shareable URL |
| Take rate | 25–35% | Lower + optional Pro subscription |
| Worker tooling | Minimal | **AI business coach, quotes, invoices, analytics** |

## 10. Monetization

1. **Marketplace commission** on booking value (below incumbents).
2. **Worker Pro subscription** — advanced CRM, analytics, AI business coach, featured placement, boosted profile.
3. **Payments margin** on processed volume.
4. **Society SaaS** — vendor management for RWAs.
5. **Future (trust-backed fintech)** — worker loans, insurance, working-capital priced on Trust Score. This is the long-game upside of portable reputation.

## 11. Success metrics (North Star + supporting)

- **North Star:** monthly **completed, verified bookings** (loop actually working end-to-end).
- GMV & net take rate; unit economics (contribution margin/booking).
- **Repeat-booking rate** and **worker-owned repeat %** (the ownership thesis).
- Worker activation (onboard→first paid job) & 90-day worker retention.
- Trust Score coverage; KYC pass rate; time-to-match; on-time %.
- CSAT / NPS (both sides); dispute rate; fraud loss %.

## 12. Assumptions, risks & mitigations

| Risk | Mitigation |
|------|-----------|
| **Regulatory** (Aadhaar storage, RBI escrow, DPDP) | Compliance baked into design from day 1 — [ADR-004](./01-architecture.md); never store raw Aadhaar; use PA/nodal partner for funds |
| Two-sided cold start | Launch dense in one city; seed supply first; society partnerships for demand |
| Disintermediation (users go off-platform) | Make on-platform *better*: escrow, warranty, dispute protection, Trust Score only counts on-platform work, masked contact |
| Trust gaming / fake reviews | Reviews only from verified paid bookings; fraud engine; Bayesian smoothing ([docs/05](./05-trust-score-engine.md)) |
| Worker quality variance | KYC + skill verification + Trust Score + warranty accountability |

## 13. Release plan (high level → detail in [backlog](./07-product-backlog.md))

- **Phase 1 (MVP, ~12–16 wks):** auth, worker onboarding + KYC, catalog, search/nearby, booking + job lifecycle (OTP/photos), payments + escrow + invoice, reviews, Trust Score v1, notifications, minimal admin.
- **Phase 2:** AI matching/pricing/quotes/invoices, emergency, warranty, chat, live tracking, worker CRM & analytics, favourites/rebook, coupons/referrals.
- **Phase 3:** apartment society, business insights, AI business coach, subscriptions, reports, expansion.

## 14. Open questions (for you)

1. **Launch city** and initial 3–4 categories to seed? (drives rate cards + supply plan)
2. **Take-rate target** and whether Pro subscription is in MVP or Phase 2?
3. Any brand/legal constraint on the name **SkillPass** before we harden it into code/domains?
