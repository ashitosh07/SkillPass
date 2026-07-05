import { BookingStatus, PaymentMethod, PaymentStatus } from '@prisma/client';
import { PaymentService } from './payment.service';

function makeBooking(overrides: Record<string, unknown> = {}) {
  return {
    id: 'b1',
    code: 'SP-TEST01',
    status: BookingStatus.COMPLETED,
    workerId: 'w1',
    finalTotal: { toNumber: () => 550 },
    estimatedTotal: { toNumber: () => 500 },
    customer: { id: 'cust1', userId: 'customerUser' },
    worker: { id: 'w1', userId: 'workerUser' },
    ...overrides,
  };
}

function makeDeps() {
  const repo = {
    upsertIntent: jest.fn().mockResolvedValue({ id: 'pay1' }),
    findByBooking: jest.fn().mockResolvedValue({ id: 'pay1', status: PaymentStatus.AUTHORIZED, amount: { toNumber: () => 550 } }),
    settle: jest
      .fn()
      .mockResolvedValue({ id: 'inv1', number: 'INV-SP-TEST01', subtotal: { toNumber: () => 550 }, taxAmount: { toNumber: () => 0 }, platformFee: { toNumber: () => 82.5 }, total: { toNumber: () => 550 }, lines: [] }),
    findInvoice: jest.fn().mockResolvedValue(null),
    findWorkerIdByUserId: jest.fn().mockResolvedValue('w1'),
    getWallet: jest.fn().mockResolvedValue(null),
    listPayouts: jest.fn().mockResolvedValue({ items: [], total: 0 }),
  };
  const gateway = { createOrder: jest.fn().mockResolvedValue({ gatewayOrderId: 'order_dev_1' }) };
  const bookings = {
    internalFind: jest.fn().mockResolvedValue(makeBooking()),
    internalMarkPaid: jest.fn().mockResolvedValue(undefined),
  };
  const trust = { recomputeForWorker: jest.fn().mockResolvedValue(undefined) };
  const notifications = { notify: jest.fn().mockResolvedValue(undefined) };
  return { repo, gateway, bookings, trust, notifications };
}

function makeService(deps: ReturnType<typeof makeDeps>) {
  return new PaymentService(deps.repo as any, deps.gateway as any, deps.bookings as any, deps.trust as any, deps.notifications as any);
}

describe('PaymentService.createIntent', () => {
  it('authorizes an escrow hold for the booking owner using its final (or estimated) total', async () => {
    const deps = makeDeps();
    const service = makeService(deps);

    const result = await service.createIntent('customerUser', 'b1', PaymentMethod.UPI);

    expect(deps.gateway.createOrder).toHaveBeenCalledWith(550);
    expect(deps.repo.upsertIntent).toHaveBeenCalledWith('b1', 550, PaymentMethod.UPI, 'order_dev_1');
    expect(result.status).toBe(PaymentStatus.AUTHORIZED);
  });

  it('rejects a customer trying to pay for someone else\'s booking', async () => {
    const deps = makeDeps();
    deps.bookings.internalFind = jest.fn().mockResolvedValue(makeBooking({ customer: { id: 'cust1', userId: 'someoneElse' } }));
    const service = makeService(deps);

    await expect(service.createIntent('customerUser', 'b1', PaymentMethod.UPI)).rejects.toMatchObject({ status: 403 });
    expect(deps.gateway.createOrder).not.toHaveBeenCalled();
  });

  it('rejects when the booking has no chargeable amount', async () => {
    const deps = makeDeps();
    deps.bookings.internalFind = jest.fn().mockResolvedValue(makeBooking({ finalTotal: null, estimatedTotal: null }));
    const service = makeService(deps);

    await expect(service.createIntent('customerUser', 'b1', PaymentMethod.UPI)).rejects.toMatchObject({ status: 422 });
  });
});

describe('PaymentService.capture — escrow release', () => {
  it('settles at 15% platform commission, marks the booking PAID, and recomputes trust', async () => {
    const deps = makeDeps();
    const service = makeService(deps);

    const result = await service.capture('customerUser', 'b1');

    expect(deps.repo.settle).toHaveBeenCalledWith(
      expect.objectContaining({ bookingId: 'b1', workerId: 'w1', amount: 550, platformFee: 82.5, workerNet: 467.5 }),
    );
    expect(deps.bookings.internalMarkPaid).toHaveBeenCalledWith('b1');
    expect(deps.trust.recomputeForWorker).toHaveBeenCalledWith('w1', 'BookingPaid');
    expect(deps.notifications.notify).toHaveBeenCalledWith(
      'workerUser',
      expect.any(String),
      expect.objectContaining({ amount: 550, workerNet: 467.5 }),
    );
    expect(result.status).toBe(BookingStatus.PAID);
  });

  it('refuses to capture a booking that was never approved (not COMPLETED)', async () => {
    const deps = makeDeps();
    deps.bookings.internalFind = jest.fn().mockResolvedValue(makeBooking({ status: BookingStatus.AWAITING_APPROVAL }));
    const service = makeService(deps);

    await expect(service.capture('customerUser', 'b1')).rejects.toMatchObject({ status: 409 });
    expect(deps.repo.settle).not.toHaveBeenCalled();
  });

  it('refuses to capture when there is no authorized payment on file (no intent was ever created)', async () => {
    const deps = makeDeps();
    deps.repo.findByBooking = jest.fn().mockResolvedValue(null);
    const service = makeService(deps);

    await expect(service.capture('customerUser', 'b1')).rejects.toMatchObject({ status: 409 });
    expect(deps.repo.settle).not.toHaveBeenCalled();
  });

  it('refuses to capture a payment that is not in AUTHORIZED status (e.g. already captured)', async () => {
    const deps = makeDeps();
    deps.repo.findByBooking = jest.fn().mockResolvedValue({ id: 'pay1', status: PaymentStatus.CAPTURED, amount: { toNumber: () => 550 } });
    const service = makeService(deps);

    await expect(service.capture('customerUser', 'b1')).rejects.toMatchObject({ status: 409 });
    expect(deps.repo.settle).not.toHaveBeenCalled();
  });

  it('refuses to capture a booking with no assigned worker', async () => {
    const deps = makeDeps();
    deps.bookings.internalFind = jest.fn().mockResolvedValue(makeBooking({ workerId: null, worker: null }));
    const service = makeService(deps);

    await expect(service.capture('customerUser', 'b1')).rejects.toMatchObject({ status: 409 });
  });
});

describe('PaymentService — invoice, wallet, payouts access control', () => {
  it('lets a participant read the invoice', async () => {
    const deps = makeDeps();
    deps.repo.findInvoice = jest.fn().mockResolvedValue({
      id: 'inv1', number: 'INV-1', subtotal: { toNumber: () => 550 }, taxAmount: { toNumber: () => 0 },
      platformFee: { toNumber: () => 82.5 }, total: { toNumber: () => 550 }, lines: [],
    });
    const service = makeService(deps);

    const invoice = await service.getInvoice('workerUser', 'b1');
    expect(invoice.number).toBe('INV-1');
  });

  it('refuses invoice access to a non-participant', async () => {
    const deps = makeDeps();
    const service = makeService(deps);

    await expect(service.getInvoice('someStranger', 'b1')).rejects.toMatchObject({ status: 403 });
  });

  it('404s when no invoice has been generated yet', async () => {
    const deps = makeDeps();
    const service = makeService(deps);

    await expect(service.getInvoice('workerUser', 'b1')).rejects.toMatchObject({ status: 404 });
  });

  it('rejects wallet/payout access from an account with no worker profile', async () => {
    const deps = makeDeps();
    deps.repo.findWorkerIdByUserId = jest.fn().mockResolvedValue(null);
    const service = makeService(deps);

    await expect(service.getWallet('customerUser')).rejects.toMatchObject({ status: 404 });
    await expect(service.getPayouts('customerUser', 1, 20)).rejects.toMatchObject({ status: 404 });
  });

  it('paginates payouts through to the repository', async () => {
    const deps = makeDeps();
    const service = makeService(deps);

    const result = await service.getPayouts('workerUser', 2, 10);

    expect(deps.repo.listPayouts).toHaveBeenCalledWith('w1', 2, 10);
    expect(result).toMatchObject({ page: 2, pageSize: 10, total: 0, items: [] });
  });
});
