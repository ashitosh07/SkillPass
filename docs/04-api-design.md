# 04 — API Design

REST over HTTPS, JSON. NestJS controllers, `@nestjs/swagger` → **OpenAPI at `/docs`**. Contracts (Zod schemas + inferred TS types) live in `packages/contracts` and are shared by the API and the Next.js app, so request/response types can never drift.

## 1. Conventions

- **Base:** `https://api.skillpass.in/api/v1` — version in the path.
- **Auth:** `Authorization: Bearer <access-jwt>`. Public endpoints marked `@Public()`.
- **Content:** `application/json`; media via presigned R2 URLs (see §7).
- **IDs:** UUID v4.
- **Money:** `{ "amount": 499.00, "currency": "INR" }`.
- **Timestamps:** UTC ISO-8601.
- **Errors:** RFC-7807 `application/problem+json`:
  ```json
  { "type":"https://skillpass.in/errors/validation",
    "title":"Validation failed", "status":422,
    "code":"Validation.Failed",
    "detail":"phone must be a valid E.164 number", "traceId":"..." }
  ```
- **Idempotency:** `Idempotency-Key: <uuid>` required on payments, booking transitions, reviews.
- **Correlation:** every response carries `X-Trace-Id`.

## 2. Pagination, filtering, sorting

List endpoints share one convention:
```
GET /workers?page=1&pageSize=20&sort=-trustScore,price&category=electrician&city=Pune
```
- **Pagination:** `page` (1-based) + `pageSize` (default 20, max 100). Cursor pagination (`?cursor=`) for infinite-scroll feeds (search, chat).
- **Sorting:** `sort=field,-field` (`-` = desc). Whitelisted per endpoint.
- **Filtering:** typed query params validated by Zod. Envelope:
  ```json
  { "items":[...], "page":1, "pageSize":20, "total":137, "totalPages":7 }
  ```

## 3. Caching & rate limiting

- **Cache (Redis, cache-aside):** `GET /categories`, `GET /w/{slug}` (public profile), `GET /services/{id}/estimate`, search result pages. `Cache-Control` + ETag; explicit invalidation on writes.
- **Rate limiting (`@nestjs/throttler`, Redis store):**
  | Bucket | Limit |
  |--------|-------|
  | `auth/otp/request` | 3 / phone / 10 min, 30 / IP / hr |
  | `auth/*` | 10 / min / IP |
  | `payments/*` | 20 / min / user |
  | default authenticated | 120 / min / user |

## 4. Auth

```
POST /auth/otp/request      { phone }                        202 { requestId, expiresInSec, resendInSec }
POST /auth/otp/verify       { requestId, phone, code, device? } 200 AuthResponse
POST /auth/google           { idToken, device? }             200 AuthResponse
POST /auth/refresh          { refreshToken }                 200 AuthResponse
POST /auth/logout           { refreshToken }                 204
GET  /me                                                     200 UserResponse
POST /me/consent            { purpose, granted, version }    204
```
`AuthResponse = { accessToken, refreshToken, accessTokenExpiresAt, isNewUser, user }`
`UserResponse = { id, phone?, email?, displayName?, roles[] }`

## 5. Discovery & workers

```
# public catalog
GET  /categories                                             200 [Category]
GET  /categories/{slug}/services                             200 [Service]
GET  /services/{id}/estimate?city=&addressId=                200 PriceEstimate

# search / nearby (the customer's core screen)
GET  /search/workers?category=&lat=&lng=&radiusKm=
        &minRating=&minTrust=&maxPrice=&availableNow=&language=
        &sort=-trustScore&page=                              200 page<WorkerCard>

# worker self-service
POST /workers/register      { headline, categoryIds[], serviceRadiusKm } 201 WorkerProfile
GET  /workers/me                                             200 WorkerProfile
PATCH/workers/me            { bio, hourlyRate, isAvailable, baseLat, baseLng, languages } 200
POST /workers/me/kyc        { kind, value }                  202 { verificationId, status }
GET  /workers/me/kyc                                         200 [KycVerification(masked)]
POST /workers/me/skills     { skillId }                      201
POST /workers/me/portfolio  (presigned upload → key)         201 PortfolioItem
PUT  /workers/me/availability { slots:[{dayOfWeek,startMin,endMin}] } 200
GET  /workers/me/jobs?status=                                200 page<BookingCard>
GET  /workers/me/analytics                                   200 WorkerAnalytics
GET  /workers/me/customers   (worker CRM: repeat customers)  200 page<CrmCustomer>

# public profile / digital business card
GET  /w/{slug}                                               200 PublicWorkerProfile
GET  /workers/{id}/trust                                     200 TrustBreakdown
GET  /workers/{id}/reviews?page=                             200 page<Review>
```
`WorkerCard = { id, slug, displayName, headline, categories[], hourlyRate, distanceKm, trustScore, band, avgRating, reviewCount, isAvailable, languages[] }`
`PublicWorkerProfile` adds portfolio, certificates, badges, verification badges — **never phone/PII**.

## 6. Bookings (critical path)

```
POST /bookings              { serviceId, addressId, scheduledFor?, workerId?, isEmergency?, notes? } 201 Booking
GET  /bookings/{id}                                          200 Booking
POST /bookings/{id}/cancel  { reason }                       200

# worker actions
POST /bookings/{id}/accept                                   200
POST /bookings/{id}/reject  { reason }                       200
POST /bookings/{id}/enroute                                  200
POST /bookings/{id}/arrive                                   200

# OTP start handshake
POST /bookings/{id}/start-otp/request                        202   (customer receives OTP)
POST /bookings/{id}/start-otp/verify   { code }              200   ARRIVED→STARTED

# execution
POST /bookings/{id}/photos  { phase, key }                   201
POST /bookings/{id}/complete { lines:[{kind,description,qty,unitPrice}] } 200 (→AWAITING_APPROVAL)

# customer approval
POST /bookings/{id}/approve                                  200   (→COMPLETED, invoice issued)
POST /bookings/{id}/dispute  { reason }                      200
POST /bookings/{id}/rebook                                   201   (clone to a new booking)
```
Out-of-order transitions → `409 Conflict` with a problem doc naming current vs allowed state. Transitions are validated server-side by the `bookings` state machine and emit domain events (→ trust, notifications).

## 7. Media (Cloudflare R2)

```
POST /media/presign   { contentType, kind }   200 { uploadUrl, key, expiresIn }
# client PUTs bytes to R2 directly, then references `key` in the owning resource.
GET  /media/{key}/url                          200 { url }   (short-lived signed GET)
```
Direct-to-R2 upload keeps large media off the API. Server validates content-type + size and records a `MediaAsset`.

## 8. Payments

```
POST /bookings/{id}/payment/intent  { method }   200 { gatewayOrderId, amount, keyId }
POST /payments/webhook   (Razorpay signature-verified)   200   # server-authoritative capture
GET  /bookings/{id}/invoice                              200 Invoice(+pdfUrl)
POST /bookings/{id}/refund  { amount?, reason }  [admin]  200
GET  /workers/me/wallet                                  200 { balance, txns[] }
GET  /workers/me/payouts                                200 [Payout]
```
**Escrow:** `payment/intent` authorizes/holds; capture-and-release to the worker happens **server-side on `approve`**, minus commission, via Razorpay Route. Payment state changes **only** via verified webhooks — never client calls.

## 9. Reviews, warranty, notifications, chat, admin (surfaces)

```
POST /bookings/{id}/review  { rating, comment, mediaKeys[] }  201   (verified bookings only)

POST /bookings/{id}/warranty            { durationDays }       201
POST /warranty/{policyId}/claims        { description }        201
GET  /warranty/claims/{id}                                     200

GET  /notifications?page=                                      200 page<Notification>
POST /notifications/{id}/read                                  204
PUT  /me/notification-preferences       { channel, isEnabled } 200

# chat over Socket.io; REST for history
GET  /conversations/{id}/messages?cursor=                      200 cursor<Message>

# admin
GET  /admin/workers?status=SUBMITTED                           200 page<WorkerReview>
POST /admin/workers/{id}/approve | /reject                     200
GET  /admin/disputes?status=OPEN                               200 page<Dispute>
GET  /admin/audit-logs?entityType=&entityId=                   200 page<AuditLog>
POST /admin/coupons                                            201
```

## 10. Realtime (Socket.io namespaces)

```
/ws/tracking       worker→customer live location (ENROUTE/ARRIVED), ETA
/ws/chat           messages + typing + read receipts
/ws/notifications  in-app push
```
JWT handshake auth; Redis adapter for horizontal scale.

## 11. Security invariants (enforced, not optional)

- Ownership checks on every scoped resource (a customer can't read another's booking).
- Phone numbers **masked** across parties; real contact only via masked-call trigger.
- Webhooks verify provider signatures; payment/KYC state changes only from verified callbacks.
- Idempotency keys mandatory on `payment/intent`, `complete`, `approve`, `review`.
- OTP/refresh secrets stored hashed; refresh tokens rotate on every use.
