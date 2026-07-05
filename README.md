# SkillPass — The Operating System for Skilled Workers

> The world's most trusted marketplace to discover, hire, and build long-term relationships with
> **verified** skilled professionals — where the **worker owns their business**: identity, pricing,
> portfolio, reviews, customer relationships, and reputation.
>
> Not another Urban Company. **LinkedIn + Uber + Google Maps + Stripe + an AI business partner** for skilled workers.

---

## Documentation Index

| # | Doc | Roadmap step | Status |
|---|-----|--------------|--------|
| 00 | [Product Requirements (PRD)](./docs/00-prd.md) | 1 | ✅ |
| 01 | [Architecture & ADRs](./docs/01-architecture.md) | 2, 7 | ✅ |
| 02 | [Database Design (PostgreSQL + Prisma)](./docs/02-database-design.md) | 3 | ✅ |
| 03 | [ER Diagram](./docs/03-er-diagram.md) | 4 | ✅ |
| 04 | [API Design](./docs/04-api-design.md) | 5 | ✅ |
| 05 | [Trust Score Engine](./docs/05-trust-score-engine.md) | (cross-cutting) | ✅ |
| 06 | [Folder Structure](./docs/06-folder-structure.md) | 7 | ✅ |
| 07 | [Product Backlog](./docs/07-product-backlog.md) | 8–13 | ✅ |
| 08 | UI Wireframes | 6 | ⏳ next |

## Roadmap tracker (your 14 steps)

| Step | Deliverable | State |
|------|-------------|-------|
| 1 | Product Requirements Document | ✅ [docs/00](./docs/00-prd.md) |
| 2 | Architecture | ✅ [docs/01](./docs/01-architecture.md) |
| 3 | Database Design | ✅ [docs/02](./docs/02-database-design.md) |
| 4 | ER Diagram | ✅ [docs/03](./docs/03-er-diagram.md) |
| 5 | API Design | ✅ [docs/04](./docs/04-api-design.md) |
| 6 | UI Wireframes | ⏳ next turn |
| 7 | Folder Structure | ✅ [docs/06](./docs/06-folder-structure.md) |
| 8 | Complete Jira Backlog | 🟡 [docs/07](./docs/07-product-backlog.md) (structure + samples; CSV export next) |
| 9 | Epics | ✅ [docs/07](./docs/07-product-backlog.md) |
| 10 | Features | ✅ [docs/07](./docs/07-product-backlog.md) |
| 11 | User Stories | 🟡 worked samples |
| 12 | Tasks | 🟡 worked samples |
| 13 | Prioritize MVP | ✅ [docs/07 §MVP](./docs/07-product-backlog.md) |
| 14 | Build module-by-module | ⏳ starts on sign-off — `auth` module first |

## Stack (locked)

| Layer | Tech |
|-------|------|
| Web | Next.js 15, React, TypeScript, Tailwind, shadcn/ui, React Query, RHF + Zod |
| Mobile | Flutter |
| Backend | **NestJS** (modular monolith), TypeScript, **Prisma**, **PostgreSQL**, **Redis**, **BullMQ**, **Socket.io**, JWT |
| Storage | Cloudflare R2 |
| Payments | Razorpay (primary), Stripe (later/intl) |
| Maps | Google Maps |
| Notifications | Firebase (push), Email, SMS, WhatsApp |
| AI | OpenAI / Claude / Gemini (behind one provider interface) |
| Deploy | Docker, Coolify, Hetzner, GitHub Actions |

## Working assumptions (correct me and I re-plan)

- Founding team ~5–7 (3–4 backend/full-stack TS, 1 web, 1 Flutter, shared DevOps), 1 PM/designer.
- 2-week sprints; assumed velocity ~40 pts/sprint after ramp.
- Target: single-city pilot in **~12–16 weeks**.
- India-first (drives KYC, payments, data-residency, WhatsApp).
- Estimation: Fibonacci story points; 1 pt ≈ half an ideal dev-day.
