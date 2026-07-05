import { ActorType, BookingStatus, JobPhase, Prisma } from '@prisma/client';

export const bookingInclude = {
  customer: { select: { id: true, userId: true } },
  worker: { select: { id: true, userId: true, publicSlug: true, headline: true } },
  service: { select: { id: true, name: true, category: { select: { name: true } } } },
  address: true,
  events: { orderBy: { createdAt: 'asc' } },
  photos: true,
} satisfies Prisma.BookingInclude;

export type BookingFull = Prisma.BookingGetPayload<{ include: typeof bookingInclude }>;

export interface CreateBookingData {
  code: string;
  customerId: string;
  workerId: string;
  serviceId: string;
  addressId: string;
  status: BookingStatus;
  scheduledFor: Date | null;
  notes: string | null;
  estimatedTotal: number | null;
}

export const BOOKING_REPOSITORY = Symbol('BOOKING_REPOSITORY');

export interface IBookingRepository {
  create(data: CreateBookingData, actorType: ActorType): Promise<BookingFull>;
  findById(id: string): Promise<BookingFull | null>;
  listForCustomer(customerId: string, page: number, pageSize: number): Promise<{ items: BookingFull[]; total: number }>;
  listForWorker(workerId: string, page: number, pageSize: number): Promise<{ items: BookingFull[]; total: number }>;
  listByStatus(status: BookingStatus, page: number, pageSize: number): Promise<{ items: BookingFull[]; total: number }>;
  transition(
    bookingId: string,
    from: BookingStatus,
    to: BookingStatus,
    actorType: ActorType,
    note: string | null,
    extra?: Prisma.BookingUpdateInput,
  ): Promise<BookingFull>;
  addPhoto(
    bookingId: string,
    phase: JobPhase,
    mediaKey: string,
    geoLat: number | null,
    geoLng: number | null,
  ): Promise<void>;
  serviceExists(serviceId: string): Promise<boolean>;
  workerExists(workerId: string): Promise<boolean>;
  /** Returns the worker's onboarding status, or null if the worker doesn't exist. */
  workerOnboardingStatus(workerId: string): Promise<string | null>;
  addressBelongsTo(addressId: string, customerId: string): Promise<boolean>;
  findWorkerIdByUserId(userId: string): Promise<string | null>;
}
