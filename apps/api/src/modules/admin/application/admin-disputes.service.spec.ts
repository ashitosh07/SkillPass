import { BookingStatus } from '@prisma/client';
import { AdminDisputesService } from './admin-disputes.service';

function makeDeps() {
  const bookings = {
    internalListByStatus: jest.fn().mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0, totalPages: 0 }),
    internalResolveDispute: jest.fn().mockResolvedValue({ id: 'b1', status: BookingStatus.COMPLETED }),
  };
  const audit = { record: jest.fn().mockResolvedValue(undefined) };
  return { bookings, audit };
}

describe('AdminDisputesService', () => {
  it('lists open disputes by filtering bookings on DISPUTED, paginated', async () => {
    const deps = makeDeps();
    const service = new AdminDisputesService(deps.bookings as any, deps.audit as any);

    await service.listOpen(1, 20);

    expect(deps.bookings.internalListByStatus).toHaveBeenCalledWith(BookingStatus.DISPUTED, 1, 20);
  });

  it('resolving a dispute delegates to the booking service and writes an audit log entry with the resolution', async () => {
    const deps = makeDeps();
    const service = new AdminDisputesService(deps.bookings as any, deps.audit as any);

    const result = await service.resolve('adminUser', 'b1', 'COMPLETE_AND_PAY', 'Photos confirm the work was done');

    expect(deps.bookings.internalResolveDispute).toHaveBeenCalledWith(
      'b1',
      'COMPLETE_AND_PAY',
      'Photos confirm the work was done',
    );
    expect(deps.audit.record).toHaveBeenCalledWith({
      actorId: 'adminUser',
      action: 'dispute.resolved',
      entityType: 'Booking',
      entityId: 'b1',
      data: { resolution: 'COMPLETE_AND_PAY', note: 'Photos confirm the work was done' },
    });
    expect(result.status).toBe(BookingStatus.COMPLETED);
  });

  it('records a null note in the audit log when the admin gives no reason', async () => {
    const deps = makeDeps();
    const service = new AdminDisputesService(deps.bookings as any, deps.audit as any);

    await service.resolve('adminUser', 'b1', 'CANCEL_AND_REFUND');

    expect(deps.audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ data: { resolution: 'CANCEL_AND_REFUND', note: null } }),
    );
  });
});
