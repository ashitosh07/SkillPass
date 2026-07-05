export interface UserSummary {
  id: string;
  phone: string | null;
  email: string | null;
  displayName: string | null;
  roles: string[];
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: string;
  isNewUser: boolean;
  user: UserSummary;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  iconKey: string | null;
}

export interface Service {
  id: string;
  name: string;
  description: string | null;
  categoryId: string;
}

export interface WorkerCard {
  id: string;
  slug: string | null;
  displayName: string | null;
  headline: string | null;
  categories: string[];
  skills: string[];
  hourlyRate: number | null;
  distanceKm: number;
  isAvailable: boolean;
  languages: string[];
  trustScore: number | null;
}

export interface Page<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface PublicWorkerProfile {
  id: string;
  slug: string | null;
  displayName: string | null;
  headline: string | null;
  bio: string | null;
  yearsExperience: number | null;
  hourlyRate: number | null;
  serviceRadiusKm: number;
  languages: string[];
  isAvailable: boolean;
  skills: { name: string; category: string; verified: boolean }[];
  portfolio: { mediaKey: string; mediaType: string; caption: string | null }[];
  certificates: { title: string; issuer: string | null; verified: boolean }[];
  verifications: Record<string, string>;
}

export interface TrustFactor {
  factor: string;
  rawValue: number;
  weight: number;
  contribution: number;
}

export interface TrustBreakdown {
  workerId: string;
  score: number | null;
  band: string;
  modelVersion: string | null;
  computedAt: string | null;
  factors: TrustFactor[];
  badges: { code: string; name: string }[];
}

export interface Review {
  id: string;
  rating: number;
  comment: string | null;
  mediaKeys: string[];
  createdAt: string;
}

export interface WorkerReviews {
  workerId: string;
  average: number;
  count: number;
  reviews: Review[];
}

export interface Address {
  id: string;
  label: string;
  line1: string;
  line2: string | null;
  city: string;
  pincode: string;
  lat: number | null;
  lng: number | null;
  isDefault: boolean;
}

export interface BookingTimelineEntry {
  fromStatus: string | null;
  toStatus: string;
  actorType: string;
  note: string | null;
  at: string;
}

export interface BookingView {
  id: string;
  code: string;
  status: string;
  isEmergency: boolean;
  scheduledFor: string | null;
  notes: string | null;
  estimatedTotal: number | null;
  finalTotal: number | null;
  cancelReason: string | null;
  customerId: string;
  service: { id: string; name: string; category: string };
  worker: { id: string; slug: string | null; headline: string | null } | null;
  address: Address;
  photos: { phase: string; mediaKey: string }[];
  timeline: BookingTimelineEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface InvoiceLineView {
  kind: string;
  description: string;
  qty: number;
  unitPrice: number;
  amount: number;
}

export interface InvoiceView {
  id: string;
  number: string;
  subtotal: number;
  taxAmount: number;
  platformFee: number;
  total: number;
  currency: string;
  lines: InvoiceLineView[];
}

export interface PaymentIntentResult {
  paymentId: string;
  gatewayOrderId: string;
  amount: number;
  currency: string;
  status: string;
}

export interface PaymentCaptureResult {
  status: string;
  amount: number;
  platformFee: number;
  workerNet: number;
  invoice: InvoiceView;
}
