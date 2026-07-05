import { Injectable } from '@nestjs/common';
import { InvoiceLineKind, Payment, PaymentMethod, PaymentStatus, Payout, PayoutStatus } from '@prisma/client';
import { PrismaService } from '../../../infra/prisma/prisma.service';
import { InvoiceWithLines, IPaymentRepository, SettleInput, WalletWithTxns } from '../application/ports';

@Injectable()
export class PrismaPaymentRepository implements IPaymentRepository {
  constructor(private readonly prisma: PrismaService) {}

  upsertIntent(
    bookingId: string,
    amount: number,
    method: PaymentMethod,
    gatewayOrderId: string,
  ): Promise<{ id: string }> {
    return this.prisma.payment.upsert({
      where: { bookingId },
      update: { amount, method, gatewayRef: gatewayOrderId, status: PaymentStatus.AUTHORIZED },
      create: { bookingId, amount, method, gatewayRef: gatewayOrderId, status: PaymentStatus.AUTHORIZED },
      select: { id: true },
    });
  }

  findByBooking(bookingId: string): Promise<Payment | null> {
    return this.prisma.payment.findUnique({ where: { bookingId } });
  }

  settle(input: SettleInput): Promise<InvoiceWithLines> {
    return this.prisma.$transaction(async (tx) => {
      await tx.payment.update({ where: { id: input.paymentId }, data: { status: PaymentStatus.CAPTURED } });

      const invoice = await tx.invoice.create({
        data: {
          bookingId: input.bookingId,
          number: `INV-${input.bookingCode}`,
          subtotal: input.amount,
          taxAmount: 0,
          platformFee: input.platformFee,
          total: input.amount,
          lines: {
            create: [
              {
                kind: InvoiceLineKind.LABOUR,
                description: 'Service labour',
                qty: 1,
                unitPrice: input.amount,
                amount: input.amount,
              },
              {
                kind: InvoiceLineKind.FEE,
                description: 'Platform fee',
                qty: 1,
                unitPrice: input.platformFee,
                amount: input.platformFee,
              },
            ],
          },
        },
        include: { lines: true },
      });

      await tx.wallet.upsert({
        where: { workerId: input.workerId },
        update: { balance: { increment: input.workerNet } },
        create: { workerId: input.workerId, balance: input.workerNet },
      });
      await tx.walletTransaction.create({
        data: { workerId: input.workerId, delta: input.workerNet, reason: `Payout for ${input.bookingCode}`, refId: input.bookingId },
      });
      await tx.payout.create({
        data: { workerId: input.workerId, bookingId: input.bookingId, amount: input.workerNet, status: PayoutStatus.PENDING },
      });

      return invoice;
    });
  }

  findInvoice(bookingId: string): Promise<InvoiceWithLines | null> {
    return this.prisma.invoice.findUnique({ where: { bookingId }, include: { lines: true } });
  }

  async findWorkerIdByUserId(userId: string): Promise<string | null> {
    const worker = await this.prisma.workerProfile.findUnique({ where: { userId }, select: { id: true } });
    return worker?.id ?? null;
  }

  getWallet(workerId: string): Promise<WalletWithTxns | null> {
    return this.prisma.wallet.findUnique({
      where: { workerId },
      include: { txns: { orderBy: { createdAt: 'desc' }, take: 50 } },
    });
  }

  async listPayouts(
    workerId: string,
    page: number,
    pageSize: number,
  ): Promise<{ items: Payout[]; total: number }> {
    const [items, total] = await Promise.all([
      this.prisma.payout.findMany({
        where: { workerId },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.payout.count({ where: { workerId } }),
    ]);
    return { items, total };
  }
}
