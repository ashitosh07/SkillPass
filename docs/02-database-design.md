# 02 — Database Design (PostgreSQL + Prisma)

**Store:** PostgreSQL 16. **Access:** Prisma ORM. **Design:** normalized (3NF), UUID PKs, `createdAt/updatedAt` everywhere, soft-delete on core aggregates, money as `Decimal(18,2)`, media as R2 keys (never blobs in DB). Refresh tokens & OTP secrets stored **hashed**. Geo: `lat/lng` columns are the source of truth; **nearby search** is served from Redis GEO sets (see [search module](./01-architecture.md)).

This schema **is** the deliverable — it becomes `prisma/schema.prisma` in the build phase. Grouped by bounded context.

---

## 1. Enums

```prisma
enum UserStatus     { ACTIVE SUSPENDED BANNED }
enum ExternalProvider { GOOGLE APPLE }
enum KycKind        { AADHAAR PAN POLICE GST BANK_ACCOUNT SKILL }
enum KycStatus      { PENDING VERIFIED FAILED EXPIRED }
enum OnboardingStatus { DRAFT SUBMITTED APPROVED REJECTED }
enum MediaType      { IMAGE VIDEO DOCUMENT }
enum BookingStatus  { REQUESTED MATCHED ACCEPTED REJECTED ENROUTE ARRIVED STARTED IN_PROGRESS AWAITING_APPROVAL COMPLETED PAID REVIEWED CANCELLED NO_SHOW DISPUTED }
enum JobPhase       { BEFORE AFTER }
enum ActorType      { CUSTOMER WORKER SYSTEM ADMIN }
enum PaymentMethod  { UPI CARD NETBANKING WALLET CASH }
enum PaymentStatus  { CREATED AUTHORIZED CAPTURED REFUNDED FAILED }
enum PayoutStatus   { PENDING PROCESSING SETTLED FAILED }
enum InvoiceLineKind { LABOUR MATERIAL FEE DISCOUNT TAX }
enum WarrantyStatus { ACTIVE EXPIRED VOID }
enum ClaimStatus    { OPEN IN_REVIEW APPROVED REJECTED RESOLVED }
enum NotificationChannel { PUSH SMS EMAIL WHATSAPP IN_APP }
enum NotificationStatus  { QUEUED SENT DELIVERED FAILED READ }
enum DisputeStatus  { OPEN IN_REVIEW RESOLVED REJECTED }
enum CouponType     { PERCENT FLAT }
enum TrustBand      { NEW BRONZE SILVER GOLD PLATINUM }
```

## 2. Identity & access

```prisma
model User {
  id            String   @id @default(uuid()) @db.Uuid
  phoneE164     String?  @unique
  phoneVerified Boolean  @default(false)
  email         String?  @unique
  emailVerified Boolean  @default(false)
  displayName   String?
  status        UserStatus @default(ACTIVE)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
  deletedAt     DateTime?

  roles          UserRole[]
  refreshTokens  RefreshToken[]
  externalLogins ExternalLogin[]
  consents       ConsentRecord[]
  worker         WorkerProfile?
  customer       CustomerProfile?
  auditLogs      AuditLog[]

  @@index([status])
  @@map("users")
}

model Role {
  id    String     @id @default(uuid()) @db.Uuid
  name  String     @unique          // Customer, Worker, Society, Admin, Support
  users UserRole[]
  @@map("roles")
}

model UserRole {
  userId String @db.Uuid
  roleId String @db.Uuid
  user   User   @relation(fields: [userId], references: [id], onDelete: Cascade)
  role   Role   @relation(fields: [roleId], references: [id])
  @@id([userId, roleId])
  @@map("user_roles")
}

model RefreshToken {
  id           String    @id @default(uuid()) @db.Uuid
  userId       String    @db.Uuid
  tokenHash    Bytes     @unique     // sha256(token) — raw token never stored
  expiresAt    DateTime
  revokedAt    DateTime?
  replacedById String?   @db.Uuid
  deviceInfo   String?
  createdAt    DateTime  @default(now())
  user         User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  @@index([userId])
  @@map("refresh_tokens")
}

model ExternalLogin {
  id          String   @id @default(uuid()) @db.Uuid
  userId      String   @db.Uuid
  provider    ExternalProvider
  providerKey String                // provider "sub"
  createdAt   DateTime @default(now())
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  @@unique([provider, providerKey])
  @@map("external_logins")
}

model ConsentRecord {              // DPDP audit trail
  id            String   @id @default(uuid()) @db.Uuid
  userId        String   @db.Uuid
  purpose       String                // kyc | marketing | location | ...
  granted       Boolean
  policyVersion String
  createdAt     DateTime @default(now())
  user          User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  @@index([userId, purpose])
  @@map("consent_records")
}
```

## 3. Catalog

```prisma
model Category {
  id       String    @id @default(uuid()) @db.Uuid
  name     String
  slug     String    @unique
  iconKey  String?
  isActive Boolean   @default(true)
  skills   Skill[]
  services Service[]
  @@map("categories")
}

model Skill {
  id           String       @id @default(uuid()) @db.Uuid
  categoryId   String       @db.Uuid
  name         String
  category     Category     @relation(fields: [categoryId], references: [id])
  workerSkills WorkerSkill[]
  @@index([categoryId])
  @@map("skills")
}

model Service {
  id          String     @id @default(uuid()) @db.Uuid
  categoryId  String     @db.Uuid
  name        String
  description String?
  isActive    Boolean    @default(true)
  category    Category   @relation(fields: [categoryId], references: [id])
  rateCards   RateCard[]
  bookings    Booking[]
  @@index([categoryId])
  @@map("services")
}

model RateCard {                    // rules-based pricing v1
  id            String   @id @default(uuid()) @db.Uuid
  serviceId     String   @db.Uuid
  city          String
  baseLabour    Decimal  @db.Decimal(18, 2)
  visitationFee Decimal  @db.Decimal(18, 2) @default(0)
  effectiveFrom DateTime
  effectiveTo   DateTime?
  service       Service  @relation(fields: [serviceId], references: [id])
  @@index([serviceId, city])
  @@map("rate_cards")
}
```

## 4. Worker (onboarding, KYC, portfolio, availability)

```prisma
model WorkerProfile {
  id               String   @id @default(uuid()) @db.Uuid
  userId           String   @unique @db.Uuid
  headline         String?
  bio              String?
  yearsExperience  Int?
  hourlyRate       Decimal? @db.Decimal(18, 2)   // worker sets their own price
  serviceRadiusKm  Int      @default(10)
  baseLat          Float?
  baseLng          Float?
  languages        String[]                       // ["hi","en","mr"]
  onboardingStatus OnboardingStatus @default(DRAFT)
  isAvailable      Boolean  @default(false)
  publicSlug       String?  @unique               // shareable profile / digital card
  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt
  deletedAt        DateTime?

  user            User               @relation(fields: [userId], references: [id], onDelete: Cascade)
  kyc             KycVerification[]
  skills          WorkerSkill[]
  portfolio       PortfolioItem[]
  certificates    Certificate[]
  availability    AvailabilitySlot[]
  bookings        Booking[]
  wallet          Wallet?
  payouts         Payout[]
  trustSnapshots  TrustScoreSnapshot[]
  badges          WorkerBadge[]
  reviews         Review[]
  favouritedBy    FavouriteWorker[]
  societyVendors  SocietyVendor[]

  @@index([onboardingStatus, isAvailable])
  @@map("worker_profiles")
}

model KycVerification {
  id          String    @id @default(uuid()) @db.Uuid
  workerId    String    @db.Uuid
  kind        KycKind
  status      KycStatus @default(PENDING)
  maskedValue String?                     // e.g. XXXXXXXX1234 — NEVER raw Aadhaar
  providerRef String?                     // token from KYC provider
  verifiedAt  DateTime?
  expiresAt   DateTime?
  createdAt   DateTime  @default(now())
  worker      WorkerProfile @relation(fields: [workerId], references: [id], onDelete: Cascade)
  @@unique([workerId, kind])
  @@map("kyc_verifications")
}

model WorkerSkill {
  id         String  @id @default(uuid()) @db.Uuid
  workerId   String  @db.Uuid
  skillId    String  @db.Uuid
  isVerified Boolean @default(false)
  worker     WorkerProfile @relation(fields: [workerId], references: [id], onDelete: Cascade)
  skill      Skill         @relation(fields: [skillId], references: [id])
  @@unique([workerId, skillId])
  @@map("worker_skills")
}

model PortfolioItem {
  id        String    @id @default(uuid()) @db.Uuid
  workerId  String    @db.Uuid
  mediaKey  String                        // R2 object key
  mediaType MediaType @default(IMAGE)
  caption   String?
  createdAt DateTime  @default(now())
  worker    WorkerProfile @relation(fields: [workerId], references: [id], onDelete: Cascade)
  @@index([workerId])
  @@map("portfolio_items")
}

model Certificate {
  id         String   @id @default(uuid()) @db.Uuid
  workerId   String   @db.Uuid
  title      String
  issuer     String?
  fileKey    String?
  isVerified Boolean  @default(false)
  issuedAt   DateTime?
  worker     WorkerProfile @relation(fields: [workerId], references: [id], onDelete: Cascade)
  @@index([workerId])
  @@map("certificates")
}

model AvailabilitySlot {
  id        String @id @default(uuid()) @db.Uuid
  workerId  String @db.Uuid
  dayOfWeek Int                            // 0..6
  startMin  Int                            // minutes from midnight (local)
  endMin    Int
  worker    WorkerProfile @relation(fields: [workerId], references: [id], onDelete: Cascade)
  @@index([workerId, dayOfWeek])
  @@map("availability_slots")
}
```

## 5. Customer

```prisma
model CustomerProfile {
  id         String   @id @default(uuid()) @db.Uuid
  userId     String   @unique @db.Uuid
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt
  user       User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  addresses  Address[]
  bookings   Booking[]
  favourites FavouriteWorker[]
  reviews    Review[]
  @@map("customer_profiles")
}

model Address {
  id         String  @id @default(uuid()) @db.Uuid
  customerId String  @db.Uuid
  label      String                        // Home, Office
  line1      String
  line2      String?
  city       String
  pincode    String
  lat        Float?
  lng        Float?
  isDefault  Boolean @default(false)
  customer   CustomerProfile @relation(fields: [customerId], references: [id], onDelete: Cascade)
  bookings   Booking[]
  @@index([customerId])
  @@map("addresses")
}

model FavouriteWorker {
  customerId String @db.Uuid
  workerId   String @db.Uuid
  createdAt  DateTime @default(now())
  customer   CustomerProfile @relation(fields: [customerId], references: [id], onDelete: Cascade)
  worker     WorkerProfile   @relation(fields: [workerId], references: [id], onDelete: Cascade)
  @@id([customerId, workerId])
  @@map("favourite_workers")
}
```

## 6. Bookings (job lifecycle)

```prisma
model Booking {
  id             String   @id @default(uuid()) @db.Uuid
  code           String   @unique               // SP-8F3K2Q
  customerId     String   @db.Uuid
  workerId       String?  @db.Uuid
  serviceId      String   @db.Uuid
  addressId      String   @db.Uuid
  status         BookingStatus @default(REQUESTED)
  isEmergency    Boolean  @default(false)
  scheduledFor   DateTime?
  startOtpHash   Bytes?                          // OTP customer gives worker to start
  notes          String?
  estimatedTotal Decimal? @db.Decimal(18, 2)
  finalTotal     Decimal? @db.Decimal(18, 2)
  cancelReason   String?
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  customer  CustomerProfile @relation(fields: [customerId], references: [id])
  worker    WorkerProfile?  @relation(fields: [workerId], references: [id])
  service   Service         @relation(fields: [serviceId], references: [id])
  address   Address         @relation(fields: [addressId], references: [id])
  events    JobEvent[]
  photos    JobPhoto[]
  invoice   Invoice?
  payment   Payment?
  review    Review?
  warranty  WarrantyPolicy?
  emergency EmergencyRequest?

  @@index([workerId, status])
  @@index([customerId, createdAt])
  @@map("bookings")
}

model JobEvent {                     // append-only state-transition log
  id         String     @id @default(uuid()) @db.Uuid
  bookingId  String     @db.Uuid
  fromStatus BookingStatus?
  toStatus   BookingStatus
  actorType  ActorType
  note       String?
  createdAt  DateTime   @default(now())
  booking    Booking    @relation(fields: [bookingId], references: [id], onDelete: Cascade)
  @@index([bookingId])
  @@map("job_events")
}

model JobPhoto {
  id        String   @id @default(uuid()) @db.Uuid
  bookingId String   @db.Uuid
  phase     JobPhase
  mediaKey  String
  geoLat    Float?                          // anti-fraud: photo geo vs booking geo
  geoLng    Float?
  takenAt   DateTime?
  createdAt DateTime @default(now())
  booking   Booking  @relation(fields: [bookingId], references: [id], onDelete: Cascade)
  @@index([bookingId])
  @@map("job_photos")
}
```

**Booking state machine** (enforced in the `bookings` service, not just the DB):
`REQUESTED → MATCHED → ACCEPTED → ENROUTE → ARRIVED → STARTED(OTP) → IN_PROGRESS → AWAITING_APPROVAL → COMPLETED → PAID → REVIEWED`; side states `REJECTED, CANCELLED, NO_SHOW, DISPUTED`.

## 7. Trust & reputation

```prisma
model TrustScoreSnapshot {
  id           String   @id @default(uuid()) @db.Uuid
  workerId     String   @db.Uuid
  score        Decimal  @db.Decimal(5, 2)   // 0..100
  band         TrustBand
  modelVersion String                       // v1, v2 ...
  triggerEvent String
  isCurrent    Boolean  @default(true)
  computedAt   DateTime @default(now())
  worker       WorkerProfile     @relation(fields: [workerId], references: [id], onDelete: Cascade)
  factors      TrustFactorValue[]
  @@index([workerId, isCurrent])
  @@map("trust_score_snapshots")
}

model TrustFactorValue {             // explainability breakdown
  id           String  @id @default(uuid()) @db.Uuid
  snapshotId   String  @db.Uuid
  factor       String                        // AvgRating, OnTimePct, CancellationRate...
  rawValue     Decimal @db.Decimal(18, 4)
  weight       Decimal @db.Decimal(6, 4)
  contribution Decimal @db.Decimal(6, 2)
  snapshot     TrustScoreSnapshot @relation(fields: [snapshotId], references: [id], onDelete: Cascade)
  @@index([snapshotId])
  @@map("trust_factor_values")
}

model Badge {
  id      String        @id @default(uuid()) @db.Uuid
  code    String        @unique   // GOLD, FAST_RESPONSE, 1000_JOBS...
  name    String
  rule    String?
  workers WorkerBadge[]
  @@map("badges")
}

model WorkerBadge {
  workerId  String   @db.Uuid
  badgeId   String   @db.Uuid
  awardedAt DateTime @default(now())
  worker    WorkerProfile @relation(fields: [workerId], references: [id], onDelete: Cascade)
  badge     Badge         @relation(fields: [badgeId], references: [id])
  @@id([workerId, badgeId])
  @@map("worker_badges")
}
```

## 8. Payments, wallet, invoices

```prisma
model Invoice {
  id          String   @id @default(uuid()) @db.Uuid
  bookingId   String   @unique @db.Uuid
  number      String   @unique
  subtotal    Decimal  @db.Decimal(18, 2)
  taxAmount   Decimal  @db.Decimal(18, 2) @default(0)   // GST
  platformFee Decimal  @db.Decimal(18, 2) @default(0)
  total       Decimal  @db.Decimal(18, 2)
  pdfKey      String?
  createdAt   DateTime @default(now())
  booking     Booking       @relation(fields: [bookingId], references: [id])
  lines       InvoiceLine[]
  @@map("invoices")
}

model InvoiceLine {
  id          String   @id @default(uuid()) @db.Uuid
  invoiceId   String   @db.Uuid
  kind        InvoiceLineKind
  description String
  qty         Decimal  @db.Decimal(9, 2) @default(1)
  unitPrice   Decimal  @db.Decimal(18, 2)
  amount      Decimal  @db.Decimal(18, 2)
  invoice     Invoice  @relation(fields: [invoiceId], references: [id], onDelete: Cascade)
  @@index([invoiceId])
  @@map("invoice_lines")
}

model Payment {
  id             String   @id @default(uuid()) @db.Uuid
  bookingId      String   @unique @db.Uuid
  amount         Decimal  @db.Decimal(18, 2)
  method         PaymentMethod
  status         PaymentStatus @default(CREATED)
  gatewayRef     String?                       // Razorpay order/payment id
  idempotencyKey String?  @unique
  createdAt      DateTime @default(now())
  booking        Booking  @relation(fields: [bookingId], references: [id])
  @@index([status])
  @@map("payments")
}

model Wallet {
  workerId  String   @id @db.Uuid
  balance   Decimal  @db.Decimal(18, 2) @default(0)
  worker    WorkerProfile     @relation(fields: [workerId], references: [id], onDelete: Cascade)
  txns      WalletTransaction[]
  @@map("wallets")
}

model WalletTransaction {
  id        String   @id @default(uuid()) @db.Uuid
  workerId  String   @db.Uuid
  delta     Decimal  @db.Decimal(18, 2)        // +credit / -debit
  reason    String
  refId     String?  @db.Uuid
  createdAt DateTime @default(now())
  wallet    Wallet   @relation(fields: [workerId], references: [workerId], onDelete: Cascade)
  @@index([workerId, createdAt])
  @@map("wallet_transactions")
}

model Payout {
  id         String   @id @default(uuid()) @db.Uuid
  workerId   String   @db.Uuid
  bookingId  String?  @db.Uuid
  amount     Decimal  @db.Decimal(18, 2)
  status     PayoutStatus @default(PENDING)
  gatewayRef String?
  settledAt  DateTime?
  createdAt  DateTime @default(now())
  worker     WorkerProfile @relation(fields: [workerId], references: [id])
  @@index([workerId, status])
  @@map("payouts")
}
```

## 9. Reviews, warranty, emergency

```prisma
model Review {
  id          String   @id @default(uuid()) @db.Uuid
  bookingId   String   @unique @db.Uuid
  customerId  String   @db.Uuid
  workerId    String   @db.Uuid
  rating      Int                              // 1..5
  comment     String?
  mediaKeys   String[]
  isPublished Boolean  @default(true)
  isModerated Boolean  @default(false)
  createdAt   DateTime @default(now())
  booking     Booking         @relation(fields: [bookingId], references: [id])
  customer    CustomerProfile @relation(fields: [customerId], references: [id])
  worker      WorkerProfile   @relation(fields: [workerId], references: [id])
  flags       ReviewFlag[]
  @@index([workerId, isPublished])
  @@map("reviews")
}

model ReviewFlag {
  id        String   @id @default(uuid()) @db.Uuid
  reviewId  String   @db.Uuid
  reason    String
  raisedBy  String   @db.Uuid
  status    String   @default("OPEN")
  createdAt DateTime @default(now())
  review    Review   @relation(fields: [reviewId], references: [id], onDelete: Cascade)
  @@index([reviewId])
  @@map("review_flags")
}

model WarrantyPolicy {
  id          String    @id @default(uuid()) @db.Uuid
  bookingId   String    @unique @db.Uuid
  durationDays Int                             // 7 / 30 / 90
  status      WarrantyStatus @default(ACTIVE)
  startsAt    DateTime
  expiresAt   DateTime
  terms       String?
  booking     Booking        @relation(fields: [bookingId], references: [id])
  claims      WarrantyClaim[]
  @@map("warranty_policies")
}

model WarrantyClaim {
  id                 String   @id @default(uuid()) @db.Uuid
  policyId           String   @db.Uuid
  description        String
  status             ClaimStatus @default(OPEN)
  reopenedBookingId  String?  @db.Uuid
  createdAt          DateTime @default(now())
  resolvedAt         DateTime?
  policy             WarrantyPolicy @relation(fields: [policyId], references: [id], onDelete: Cascade)
  @@index([policyId])
  @@map("warranty_claims")
}

model EmergencyRequest {
  id         String   @id @default(uuid()) @db.Uuid
  bookingId  String   @unique @db.Uuid
  priority   Int      @default(1)
  radiusKm   Int      @default(5)
  createdAt  DateTime @default(now())
  booking    Booking  @relation(fields: [bookingId], references: [id], onDelete: Cascade)
  @@map("emergency_requests")
}
```

## 10. Chat, notifications, media

```prisma
model Conversation {
  id         String   @id @default(uuid()) @db.Uuid
  bookingId  String?  @db.Uuid
  createdAt  DateTime @default(now())
  messages   Message[]
  @@index([bookingId])
  @@map("conversations")
}

model Message {
  id             String   @id @default(uuid()) @db.Uuid
  conversationId String   @db.Uuid
  senderUserId   String   @db.Uuid
  body           String?
  mediaKey       String?
  readAt         DateTime?
  createdAt      DateTime @default(now())
  conversation   Conversation @relation(fields: [conversationId], references: [id], onDelete: Cascade)
  @@index([conversationId, createdAt])
  @@map("messages")
}

model Notification {
  id           String   @id @default(uuid()) @db.Uuid
  userId       String   @db.Uuid
  channel      NotificationChannel
  templateCode String
  payload      Json
  status       NotificationStatus @default(QUEUED)
  providerRef  String?
  sentAt       DateTime?
  createdAt    DateTime @default(now())
  @@index([userId, createdAt])
  @@map("notifications")
}

model NotificationPreference {
  userId    String  @db.Uuid
  channel   NotificationChannel
  isEnabled Boolean @default(true)
  @@id([userId, channel])
  @@map("notification_preferences")
}

model MediaAsset {                   // R2 upload registry
  id           String    @id @default(uuid()) @db.Uuid
  ownerUserId  String    @db.Uuid
  key          String    @unique      // R2 object key
  mediaType    MediaType
  contentType  String
  sizeBytes    Int?
  createdAt    DateTime  @default(now())
  @@index([ownerUserId])
  @@map("media_assets")
}
```

## 11. Society, coupons, referrals, audit, outbox

```prisma
model Society {
  id        String    @id @default(uuid()) @db.Uuid
  name      String
  city      String
  pincode   String
  adminUserId String  @db.Uuid
  createdAt DateTime  @default(now())
  residents Resident[]
  notices   Notice[]
  vendors   SocietyVendor[]
  complaints Complaint[]
  @@map("societies")
}

model Resident {
  id         String  @id @default(uuid()) @db.Uuid
  societyId  String  @db.Uuid
  userId     String  @db.Uuid
  unit       String?
  isApproved Boolean @default(false)
  society    Society @relation(fields: [societyId], references: [id], onDelete: Cascade)
  @@unique([societyId, userId])
  @@map("residents")
}

model Notice {
  id        String   @id @default(uuid()) @db.Uuid
  societyId String   @db.Uuid
  title     String
  body      String
  postedBy  String   @db.Uuid
  createdAt DateTime @default(now())
  society   Society  @relation(fields: [societyId], references: [id], onDelete: Cascade)
  @@index([societyId])
  @@map("notices")
}

model SocietyVendor {
  id            String  @id @default(uuid()) @db.Uuid
  societyId     String  @db.Uuid
  workerId      String  @db.Uuid
  isRecommended Boolean @default(false)
  society       Society       @relation(fields: [societyId], references: [id], onDelete: Cascade)
  worker        WorkerProfile @relation(fields: [workerId], references: [id])
  @@unique([societyId, workerId])
  @@map("society_vendors")
}

model Complaint {
  id         String   @id @default(uuid()) @db.Uuid
  societyId  String   @db.Uuid
  raisedBy   String   @db.Uuid
  subject    String
  body       String?
  status     String   @default("OPEN")
  createdAt  DateTime @default(now())
  society    Society  @relation(fields: [societyId], references: [id], onDelete: Cascade)
  @@index([societyId, status])
  @@map("complaints")
}

model Coupon {
  id         String    @id @default(uuid()) @db.Uuid
  code       String    @unique
  type       CouponType
  value      Decimal   @db.Decimal(18, 2)
  maxRedemptions Int?
  redeemed   Int       @default(0)
  expiresAt  DateTime?
  isActive   Boolean   @default(true)
  @@map("coupons")
}

model Referral {
  id           String   @id @default(uuid()) @db.Uuid
  referrerId   String   @db.Uuid
  referredId   String?  @db.Uuid
  code         String   @unique
  rewardAmount Decimal? @db.Decimal(18, 2)
  status       String   @default("PENDING")
  createdAt    DateTime @default(now())
  @@index([referrerId])
  @@map("referrals")
}

model AuditLog {                    // append-only
  id         String   @id @default(uuid()) @db.Uuid
  actorId    String?  @db.Uuid
  action     String
  entityType String
  entityId   String?
  data       Json?
  ipAddress  String?
  createdAt  DateTime @default(now())
  actor      User?    @relation(fields: [actorId], references: [id])
  @@index([entityType, entityId])
  @@map("audit_logs")
}

model OutboxMessage {               // transactional outbox → BullMQ
  id            String   @id @default(uuid()) @db.Uuid
  type          String
  payload       Json
  processedAt   DateTime?
  attempts      Int      @default(0)
  createdAt     DateTime @default(now())
  @@index([processedAt])
  @@map("outbox_messages")
}
```

## 12. Cross-cutting notes

- **Indexing:** hot paths indexed (`bookings(workerId,status)`, `bookings(customerId,createdAt)`, current trust snapshot, `users.phoneE164` unique). Add partial index `WHERE isCurrent` for trust.
- **Geo/nearby:** `lat/lng` are truth; candidate workers for "nearby" come from **Redis GEO** (`GEOSEARCH`), refined in Postgres. Introduce PostGIS if spatial queries grow.
- **Money:** `Decimal(18,2)` + a single platform currency (INR) for MVP; a `currency` column ships when we go multi-currency.
- **Soft-delete + crypto-shred** for DPDP erasure. PII (KYC/bank) is field-encrypted in the app layer with keys in the host secret store; every read audited.
- **Migrations:** `prisma migrate` in CI; applied as a gated deploy step (never auto-migrate on boot in prod).
- Seeds: roles, categories/skills/services, badges, a dev rate card.
