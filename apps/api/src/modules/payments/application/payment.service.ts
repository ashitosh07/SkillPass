import { Inject, Injectable } from '@nestjs/common';
import { BookingStatus, Payout, PaymentMethod, PaymentStatus } from '@prisma/client';
import { Page, toPage } from '../../../common/pagination/page';
import { BookingService } from '../../bookings/application/booking.service';
import { BookingFull } from '../../bookings/application/ports';
import { NotificationService } from '../../notifications/application/notification.service';
import { NotificationTemplates } from '../../notifications/application/templates';
import { TrustService } from '../../trust/application/trust.service';
import { PaymentErrors } from '../payments.errors';
import { InvoiceView, WalletView, toInvoiceView, toWalletView } from './contracts';
import { IPaymentGateway, IPaymentRepository, PAYMENT_GATEWAY, PAYMENT_REPOSITORY } from './ports';

const PLATFORM_COMMISSION = 0.15;
const round2 = (n: number): number => Math.round(n * 100) / 100;

export interface CaptureResult {
  status: string;
  amount: number;
  platformFee: number;
  workerNet: number;
  invoice: InvoiceView;
}

@Injectable()
export class PaymentService {
  constructor(
    @Inject(PAYMENT_REPOSITORY) private readonly repo: IPaymentRepository,
    @Inject(PAYMENT_GATEWAY) private readonly gateway: IPaymentGateway,
    private readonly bookings: BookingService,
    private readonly trust: TrustService,
    private readonly notifications: NotificationService,
  ) {}

  /** Escrow hold: authorize funds for a booking (customer). */
  async createIntent(userId: string, bookingId: string, method: PaymentMethod) {
    const booking = await this.requireCustomerBooking(userId, bookingId);
    const amount = this.bookingAmount(booking);
    if (amount <= 0) throw PaymentErrors.amountUnavailable();

    const order = await this.gateway.createOrder(amount);
    const payment = await this.repo.upsertIntent(bookingId, amount, method, order.gatewayOrderId);

    return {
      paymentId: payment.id,
      gatewayOrderId: order.gatewayOrderId,
      amount,
      currency: 'INR',
      status: PaymentStatus.AUTHORIZED,
    };
  }

  /** Capture the held funds after approval: invoice + wallet + payout, → PAID, recompute trust. */
  async capture(userId: string, bookingId: string): Promise<CaptureResult> {
    const booking = await this.requireCustomerBooking(userId, bookingId);
    if (booking.status !== BookingStatus.COMPLETED) throw PaymentErrors.notApproved();
    if (!booking.workerId) throw PaymentErrors.noWorker();

    const payment = await this.repo.findByBooking(bookingId);
    if (!payment || payment.status !== PaymentStatus.AUTHORIZED) throw PaymentErrors.noAuthorizedPayment();

    const amount = booking.finalTotal ? booking.finalTotal.toNumber() : payment.amount.toNumber();
    const platformFee = round2(amount * PLATFORM_COMMISSION);
    const workerNet = round2(amount - platformFee);

    const invoice = await this.repo.settle({
      bookingId,
      bookingCode: booking.code,
      paymentId: payment.id,
      workerId: booking.workerId,
      amount,
      platformFee,
      workerNet,
    });

    await this.bookings.internalMarkPaid(bookingId);
    await this.trust.recomputeForWorker(booking.workerId, 'BookingPaid');

    if (booking.worker) {
      await this.notifications.notify(booking.worker.userId, NotificationTemplates.PaymentCaptured, {
        bookingCode: booking.code,
        amount,
        workerNet,
      });
    }

    return { status: BookingStatus.PAID, amount, platformFee, workerNet, invoice: toInvoiceView(invoice) };
  }

  async getInvoice(userId: string, bookingId: string): Promise<InvoiceView> {
    const booking = await this.bookings.internalFind(bookingId);
    if (!booking) throw PaymentErrors.bookingNotFound();
    if (booking.customer.userId !== userId && booking.worker?.userId !== userId) {
      throw PaymentErrors.forbidden();
    }
    const invoice = await this.repo.findInvoice(bookingId);
    if (!invoice) throw PaymentErrors.invoiceNotFound();
    return toInvoiceView(invoice);
  }

  async getWallet(userId: string): Promise<WalletView> {
    const workerId = await this.requireWorkerId(userId);
    return toWalletView(await this.repo.getWallet(workerId));
  }

  async getPayouts(userId: string, page: number, pageSize: number): Promise<Page<Payout>> {
    const workerId = await this.requireWorkerId(userId);
    const { items, total } = await this.repo.listPayouts(workerId, page, pageSize);
    return toPage(items, page, pageSize, total);
  }

  // --- helpers -------------------------------------------------------------

  private async requireCustomerBooking(userId: string, bookingId: string): Promise<BookingFull> {
    const booking = await this.bookings.internalFind(bookingId);
    if (!booking) throw PaymentErrors.bookingNotFound();
    if (booking.customer.userId !== userId) throw PaymentErrors.forbidden();
    return booking;
  }

  private async requireWorkerId(userId: string): Promise<string> {
    const workerId = await this.repo.findWorkerIdByUserId(userId);
    if (!workerId) throw PaymentErrors.notAWorker();
    return workerId;
  }

  private bookingAmount(booking: BookingFull): number {
    if (booking.finalTotal) return booking.finalTotal.toNumber();
    if (booking.estimatedTotal) return booking.estimatedTotal.toNumber();
    return 0;
  }
}
