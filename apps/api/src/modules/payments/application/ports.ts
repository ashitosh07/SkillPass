import { Payment, PaymentMethod, Payout, Prisma } from '@prisma/client';

export type InvoiceWithLines = Prisma.InvoiceGetPayload<{ include: { lines: true } }>;
export type WalletWithTxns = Prisma.WalletGetPayload<{ include: { txns: true } }>;

export interface SettleInput {
  bookingId: string;
  bookingCode: string;
  paymentId: string;
  workerId: string;
  amount: number;
  platformFee: number;
  workerNet: number;
}

export const PAYMENT_REPOSITORY = Symbol('PAYMENT_REPOSITORY');

export interface IPaymentRepository {
  upsertIntent(bookingId: string, amount: number, method: PaymentMethod, gatewayOrderId: string): Promise<{ id: string }>;
  findByBooking(bookingId: string): Promise<Payment | null>;
  settle(input: SettleInput): Promise<InvoiceWithLines>;
  findInvoice(bookingId: string): Promise<InvoiceWithLines | null>;
  findWorkerIdByUserId(userId: string): Promise<string | null>;
  getWallet(workerId: string): Promise<WalletWithTxns | null>;
  listPayouts(workerId: string, page: number, pageSize: number): Promise<{ items: Payout[]; total: number }>;
}

export const PAYMENT_GATEWAY = Symbol('PAYMENT_GATEWAY');

/** Abstracts Razorpay (primary) / Stripe. Swapping providers = one adapter. */
export interface IPaymentGateway {
  createOrder(amount: number): Promise<{ gatewayOrderId: string }>;
}
