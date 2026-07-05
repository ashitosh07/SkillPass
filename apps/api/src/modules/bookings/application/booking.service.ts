import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ActorType, BookingStatus, JobPhase } from '@prisma/client';
import { Page, toPage } from '../../../common/pagination/page';
import { AttemptLimitedCodeService } from '../../../infra/redis/attempt-limited-code.service';
import { CustomerService } from '../../customers/application/customer.service';
import { NotificationService } from '../../notifications/application/notification.service';
import { NotificationTemplates } from '../../notifications/application/templates';
import { BookingErrors } from '../bookings.errors';
import { generateBookingCode } from '../domain/code';
import { canTransition } from '../domain/state-machine';
import { BookingView, toBookingView } from './contracts';
import { BOOKING_REPOSITORY, BookingFull, IBookingRepository } from './ports';

export interface CreateBookingInput {
  serviceId: string;
  addressId: string;
  workerId: string;
  scheduledFor?: string;
  notes?: string;
  estimatedTotal?: number;
}

export interface AddPhotoInput {
  phase: JobPhase;
  mediaKey: string;
  geoLat?: number;
  geoLng?: number;
}

@Injectable()
export class BookingService {
  private readonly logger = new Logger(BookingService.name);

  constructor(
    @Inject(BOOKING_REPOSITORY) private readonly repo: IBookingRepository,
    private readonly customers: CustomerService,
    private readonly notifications: NotificationService,
    private readonly startCodes: AttemptLimitedCodeService,
    private readonly config: ConfigService,
  ) {}

  // --- create & read -------------------------------------------------------

  async create(userId: string, input: CreateBookingInput): Promise<BookingView> {
    const { id: customerId } = await this.customers.ensure(userId);

    if (!(await this.repo.serviceExists(input.serviceId))) throw BookingErrors.serviceNotFound();

    const onboardingStatus = await this.repo.workerOnboardingStatus(input.workerId);
    if (onboardingStatus === null) throw BookingErrors.workerNotFound();
    if (onboardingStatus !== 'APPROVED') throw BookingErrors.workerNotApproved();

    if (!(await this.repo.addressBelongsTo(input.addressId, customerId))) throw BookingErrors.addressNotYours();

    const booking = await this.repo.create(
      {
        code: generateBookingCode(),
        customerId,
        workerId: input.workerId,
        serviceId: input.serviceId,
        addressId: input.addressId,
        status: BookingStatus.MATCHED, // customer chose a worker → awaiting worker acceptance
        scheduledFor: input.scheduledFor ? new Date(input.scheduledFor) : null,
        notes: input.notes ?? null,
        estimatedTotal: input.estimatedTotal ?? null,
      },
      ActorType.CUSTOMER,
    );

    if (booking.worker) {
      await this.notifications.notify(booking.worker.userId, NotificationTemplates.BookingRequested, {
        bookingCode: booking.code,
        serviceName: booking.service.name,
      });
    }

    return toBookingView(booking);
  }

  async get(userId: string, id: string): Promise<BookingView> {
    const booking = await this.load(id);
    this.assertParticipant(booking, userId);
    return toBookingView(booking);
  }

  async listMine(userId: string, role: 'customer' | 'worker', page: number, pageSize: number): Promise<Page<BookingView>> {
    if (role === 'worker') {
      const workerId = await this.repo.findWorkerIdByUserId(userId);
      if (!workerId) return toPage([], page, pageSize, 0);
      const { items, total } = await this.repo.listForWorker(workerId, page, pageSize);
      return toPage(items.map(toBookingView), page, pageSize, total);
    }
    const { id: customerId } = await this.customers.ensure(userId);
    const { items, total } = await this.repo.listForCustomer(customerId, page, pageSize);
    return toPage(items.map(toBookingView), page, pageSize, total);
  }

  // --- worker actions ------------------------------------------------------

  accept(userId: string, id: string): Promise<BookingView> {
    return this.workerTransition(userId, id, BookingStatus.ACCEPTED, 'Accepted by worker', {
      recipient: 'customer',
      template: NotificationTemplates.BookingAccepted,
    });
  }

  reject(userId: string, id: string, reason?: string): Promise<BookingView> {
    return this.workerTransition(userId, id, BookingStatus.REJECTED, reason ?? 'Rejected by worker', {
      recipient: 'customer',
      template: NotificationTemplates.BookingRejected,
    });
  }

  enroute(userId: string, id: string): Promise<BookingView> {
    return this.workerTransition(userId, id, BookingStatus.ENROUTE, 'Worker en route', {
      recipient: 'customer',
      template: NotificationTemplates.BookingEnroute,
    });
  }

  arrive(userId: string, id: string): Promise<BookingView> {
    return this.workerTransition(userId, id, BookingStatus.ARRIVED, 'Worker arrived', {
      recipient: 'customer',
      template: NotificationTemplates.BookingArrived,
    });
  }

  async complete(userId: string, id: string, finalTotal?: number): Promise<BookingView> {
    const booking = await this.load(id);
    this.assertWorker(booking, userId);
    this.assertTransition(booking.status, BookingStatus.AWAITING_APPROVAL);
    const updated = await this.repo.transition(
      id,
      booking.status,
      BookingStatus.AWAITING_APPROVAL,
      ActorType.WORKER,
      'Work completed, awaiting customer approval',
      finalTotal != null ? { finalTotal } : undefined,
    );
    await this.notifications.notify(booking.customer.userId, NotificationTemplates.BookingCompleted, {
      bookingCode: booking.code,
    });
    return toBookingView(updated);
  }

  // --- OTP start handshake -------------------------------------------------
  // Backed by the same hashed/TTL'd/attempt-locked Redis primitive as login OTP
  // (AttemptLimitedCodeService) — a bare Postgres-column hash with no expiry or
  // lockout was previously brute-forceable within the 9,000 possible 4-digit codes.

  async requestStartOtp(userId: string, id: string): Promise<{ requested: true }> {
    const booking = await this.load(id);
    this.assertWorker(booking, userId);
    if (booking.status !== BookingStatus.ARRIVED) {
      throw BookingErrors.invalidTransition(booking.status, BookingStatus.STARTED);
    }

    const length = this.config.get<number>('bookingOtp.length') ?? 4;
    const ttlSeconds = this.config.get<number>('bookingOtp.ttlSeconds') ?? 900;
    const code = await this.startCodes.issue(this.startOtpKey(id), length, ttlSeconds);

    // Dev delivery — logged here for convenience AND recorded via the notification center.
    this.logger.log(`[DEV BOOKING OTP] booking ${booking.code}: start code ${code}`);
    await this.notifications.notify(booking.customer.userId, NotificationTemplates.StartOtpIssued, {
      bookingCode: booking.code,
      code,
    });
    return { requested: true };
  }

  async verifyStartOtp(userId: string, id: string, code: string): Promise<BookingView> {
    const booking = await this.load(id);
    this.assertWorker(booking, userId);
    if (booking.status !== BookingStatus.ARRIVED) {
      throw BookingErrors.invalidTransition(booking.status, BookingStatus.STARTED);
    }

    const maxAttempts = this.config.get<number>('bookingOtp.maxAttempts') ?? 5;
    const result = await this.startCodes.verify(this.startOtpKey(id), code, maxAttempts);
    if (result === 'too_many_attempts') throw BookingErrors.otpTooManyAttempts();
    if (result !== 'ok') throw BookingErrors.otpInvalid();

    const updated = await this.repo.transition(
      id,
      booking.status,
      BookingStatus.STARTED,
      ActorType.WORKER,
      'Start OTP verified',
    );
    return toBookingView(updated);
  }

  // --- photos --------------------------------------------------------------

  async addPhoto(userId: string, id: string, input: AddPhotoInput): Promise<BookingView> {
    const booking = await this.load(id);
    this.assertWorker(booking, userId);
    if (booking.status !== BookingStatus.STARTED && booking.status !== BookingStatus.IN_PROGRESS) {
      throw BookingErrors.invalidPhotoState();
    }
    await this.repo.addPhoto(id, input.phase, input.mediaKey, input.geoLat ?? null, input.geoLng ?? null);
    return toBookingView(await this.load(id));
  }

  // --- customer actions ----------------------------------------------------

  async approve(userId: string, id: string): Promise<BookingView> {
    const booking = await this.load(id);
    this.assertCustomer(booking, userId);
    this.assertTransition(booking.status, BookingStatus.COMPLETED);
    const updated = await this.repo.transition(
      id,
      booking.status,
      BookingStatus.COMPLETED,
      ActorType.CUSTOMER,
      'Approved by customer',
    );
    if (booking.worker) {
      await this.notifications.notify(booking.worker.userId, NotificationTemplates.BookingApproved, {
        bookingCode: booking.code,
      });
    }
    return toBookingView(updated);
  }

  async dispute(userId: string, id: string, reason?: string): Promise<BookingView> {
    const booking = await this.load(id);
    this.assertParticipant(booking, userId);
    this.assertTransition(booking.status, BookingStatus.DISPUTED);
    const updated = await this.repo.transition(
      id,
      booking.status,
      BookingStatus.DISPUTED,
      booking.customer.userId === userId ? ActorType.CUSTOMER : ActorType.WORKER,
      reason ?? 'Raised for admin review',
    );
    return toBookingView(updated);
  }

  async cancel(userId: string, id: string, reason?: string): Promise<BookingView> {
    const booking = await this.load(id);
    this.assertParticipant(booking, userId);
    this.assertTransition(booking.status, BookingStatus.CANCELLED);
    const actor = booking.customer.userId === userId ? ActorType.CUSTOMER : ActorType.WORKER;
    const updated = await this.repo.transition(
      id,
      booking.status,
      BookingStatus.CANCELLED,
      actor,
      reason ?? null,
      { cancelReason: reason ?? null },
    );
    const otherPartyId = actor === ActorType.CUSTOMER ? booking.worker?.userId : booking.customer.userId;
    if (otherPartyId) {
      await this.notifications.notify(otherPartyId, NotificationTemplates.BookingCancelled, {
        bookingCode: booking.code,
        reason: reason ?? null,
      });
    }
    return toBookingView(updated);
  }

  // --- internal (called by payments/reviews modules) -----------------------

  /** Read a booking without an auth check — the caller enforces authorization. */
  internalFind(id: string): Promise<BookingFull | null> {
    return this.repo.findById(id);
  }

  /** COMPLETED → PAID, driven by the payments module after capture. */
  async internalMarkPaid(id: string): Promise<void> {
    const booking = await this.load(id);
    this.assertTransition(booking.status, BookingStatus.PAID);
    await this.repo.transition(id, booking.status, BookingStatus.PAID, ActorType.SYSTEM, 'Payment captured');
  }

  /** PAID → REVIEWED, driven by the reviews module after a review is posted. */
  async internalMarkReviewed(id: string): Promise<void> {
    const booking = await this.load(id);
    if (booking.status !== BookingStatus.PAID) return;
    await this.repo.transition(id, booking.status, BookingStatus.REVIEWED, ActorType.SYSTEM, 'Review posted');
  }

  /** Admin-only: list bookings by status (e.g. all open disputes). */
  async internalListByStatus(status: BookingStatus, page: number, pageSize: number): Promise<Page<BookingView>> {
    const { items, total } = await this.repo.listByStatus(status, page, pageSize);
    return toPage(items.map(toBookingView), page, pageSize, total);
  }

  /** Admin-only: resolve a DISPUTED booking either in the worker's or the customer's favour. */
  async internalResolveDispute(
    id: string,
    resolution: 'COMPLETE_AND_PAY' | 'CANCEL_AND_REFUND',
    note: string | null,
  ): Promise<BookingView> {
    const booking = await this.load(id);
    if (booking.status !== BookingStatus.DISPUTED) {
      throw BookingErrors.invalidTransition(booking.status, BookingStatus.COMPLETED);
    }

    const to = resolution === 'COMPLETE_AND_PAY' ? BookingStatus.COMPLETED : BookingStatus.CANCELLED;
    const updated = await this.repo.transition(
      id,
      booking.status,
      to,
      ActorType.ADMIN,
      note ?? `Dispute resolved: ${resolution}`,
      to === BookingStatus.CANCELLED ? { cancelReason: note ?? 'Dispute resolved in customer favour' } : undefined,
    );

    const template =
      to === BookingStatus.COMPLETED ? NotificationTemplates.BookingApproved : NotificationTemplates.BookingCancelled;
    if (booking.worker) {
      await this.notifications.notify(booking.worker.userId, template, { bookingCode: booking.code, reason: note });
    }
    await this.notifications.notify(booking.customer.userId, template, { bookingCode: booking.code, reason: note });

    return toBookingView(updated);
  }

  // --- helpers -------------------------------------------------------------

  private async workerTransition(
    userId: string,
    id: string,
    to: BookingStatus,
    note: string,
    notify: { recipient: 'customer' | 'worker'; template: string },
  ): Promise<BookingView> {
    const booking = await this.load(id);
    this.assertWorker(booking, userId);
    this.assertTransition(booking.status, to);
    const updated = await this.repo.transition(id, booking.status, to, ActorType.WORKER, note);

    const recipientId = notify.recipient === 'customer' ? booking.customer.userId : booking.worker?.userId;
    if (recipientId) {
      await this.notifications.notify(recipientId, notify.template, { bookingCode: booking.code });
    }

    return toBookingView(updated);
  }

  private async load(id: string): Promise<BookingFull> {
    const booking = await this.repo.findById(id);
    if (!booking) throw BookingErrors.notFound();
    return booking;
  }

  private assertTransition(from: BookingStatus, to: BookingStatus): void {
    if (!canTransition(from, to)) throw BookingErrors.invalidTransition(from, to);
  }

  private assertParticipant(booking: BookingFull, userId: string): void {
    if (booking.customer.userId !== userId && booking.worker?.userId !== userId) {
      throw BookingErrors.forbidden();
    }
  }

  private assertWorker(booking: BookingFull, userId: string): void {
    if (booking.worker?.userId !== userId) throw BookingErrors.forbidden();
  }

  private assertCustomer(booking: BookingFull, userId: string): void {
    if (booking.customer.userId !== userId) throw BookingErrors.forbidden();
  }

  private startOtpKey(bookingId: string): string {
    return `booking-otp:${bookingId}`;
  }
}
