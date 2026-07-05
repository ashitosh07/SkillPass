# 03 — ER Diagram

Mermaid renders on GitHub, in VS Code (Markdown Preview Mermaid extension), and most doc tools. Relationships mirror [docs/02](./02-database-design.md). Trimmed to the core for readability; peripheral tables (coupons, referrals, notices, outbox, audit) are in the schema doc.

```mermaid
erDiagram
    USER ||--o{ USER_ROLE : has
    ROLE ||--o{ USER_ROLE : grants
    USER ||--o{ REFRESH_TOKEN : owns
    USER ||--o{ EXTERNAL_LOGIN : links
    USER ||--o{ CONSENT_RECORD : records
    USER ||--o| WORKER_PROFILE : "is (optional)"
    USER ||--o| CUSTOMER_PROFILE : "is (optional)"

    CUSTOMER_PROFILE ||--o{ ADDRESS : saves
    CUSTOMER_PROFILE ||--o{ BOOKING : places
    CUSTOMER_PROFILE ||--o{ FAVOURITE_WORKER : favourites
    CUSTOMER_PROFILE ||--o{ REVIEW : writes

    WORKER_PROFILE ||--o{ KYC_VERIFICATION : verifies
    WORKER_PROFILE ||--o{ WORKER_SKILL : offers
    WORKER_PROFILE ||--o{ PORTFOLIO_ITEM : showcases
    WORKER_PROFILE ||--o{ CERTIFICATE : holds
    WORKER_PROFILE ||--o{ AVAILABILITY_SLOT : sets
    WORKER_PROFILE ||--o{ BOOKING : fulfils
    WORKER_PROFILE ||--o| WALLET : has
    WORKER_PROFILE ||--o{ PAYOUT : receives
    WORKER_PROFILE ||--o{ TRUST_SCORE_SNAPSHOT : scored_by
    WORKER_PROFILE ||--o{ WORKER_BADGE : earns
    WORKER_PROFILE ||--o{ REVIEW : receives
    WORKER_PROFILE ||--o{ FAVOURITE_WORKER : favourited_in

    CATEGORY ||--o{ SKILL : contains
    CATEGORY ||--o{ SERVICE : contains
    SKILL   ||--o{ WORKER_SKILL : mapped_to
    SERVICE ||--o{ RATE_CARD : priced_by
    SERVICE ||--o{ BOOKING : booked_as

    BOOKING ||--o{ JOB_EVENT : logs
    BOOKING ||--o{ JOB_PHOTO : captures
    BOOKING ||--o| INVOICE : bills
    BOOKING ||--o| PAYMENT : paid_by
    BOOKING ||--o| REVIEW : reviewed_by
    BOOKING ||--o| WARRANTY_POLICY : warranted_by
    BOOKING ||--o| EMERGENCY_REQUEST : escalated_by
    BOOKING }o--|| ADDRESS : at

    INVOICE ||--o{ INVOICE_LINE : itemizes
    WALLET  ||--o{ WALLET_TRANSACTION : ledgers
    TRUST_SCORE_SNAPSHOT ||--o{ TRUST_FACTOR_VALUE : explains
    BADGE ||--o{ WORKER_BADGE : awarded_as
    WARRANTY_POLICY ||--o{ WARRANTY_CLAIM : claimed_by
    REVIEW ||--o{ REVIEW_FLAG : flagged_by

    SOCIETY ||--o{ RESIDENT : houses
    SOCIETY ||--o{ SOCIETY_VENDOR : lists
    WORKER_PROFILE ||--o{ SOCIETY_VENDOR : listed_in

    USER {
      uuid id PK
      string phoneE164 UK
      string email UK
      enum status
    }
    WORKER_PROFILE {
      uuid id PK
      uuid userId FK
      decimal hourlyRate
      int serviceRadiusKm
      float baseLat
      float baseLng
      string publicSlug UK
      enum onboardingStatus
    }
    BOOKING {
      uuid id PK
      string code UK
      uuid customerId FK
      uuid workerId FK
      uuid serviceId FK
      enum status
      bool isEmergency
      decimal finalTotal
    }
    TRUST_SCORE_SNAPSHOT {
      uuid id PK
      uuid workerId FK
      decimal score
      enum band
      string modelVersion
      bool isCurrent
    }
    PAYMENT {
      uuid id PK
      uuid bookingId FK
      decimal amount
      enum method
      enum status
    }
```

## Cardinality cheatsheet

| Relationship | Type | Note |
|--------------|------|------|
| User ↔ WorkerProfile / CustomerProfile | 1 ↔ 0..1 | A user may be a worker, a customer, or both |
| WorkerProfile ↔ Booking | 1 ↔ 0..N | `workerId` nullable until matched |
| CustomerProfile ↔ Booking | 1 ↔ 0..N | |
| Booking ↔ Invoice/Payment/Review/Warranty | 1 ↔ 0..1 | Created as the job progresses |
| WorkerProfile ↔ TrustScoreSnapshot | 1 ↔ 0..N | One row flagged `isCurrent` |
| Society ↔ WorkerProfile | N ↔ N | via `SocietyVendor` |
| Customer ↔ WorkerProfile | N ↔ N | via `FavouriteWorker` |
