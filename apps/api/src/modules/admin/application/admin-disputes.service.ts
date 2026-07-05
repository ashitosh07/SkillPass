import { Injectable } from '@nestjs/common';
import { BookingStatus } from '@prisma/client';
import { BookingService } from '../../bookings/application/booking.service';
import { AuditLogService } from './audit-log.service';

export type DisputeResolution = 'COMPLETE_AND_PAY' | 'CANCEL_AND_REFUND';

@Injectable()
export class AdminDisputesService {
  constructor(
    private readonly bookings: BookingService,
    private readonly audit: AuditLogService,
  ) {}

  listOpen(page: number, pageSize: number) {
    return this.bookings.internalListByStatus(BookingStatus.DISPUTED, page, pageSize);
  }

  async resolve(adminUserId: string, bookingId: string, resolution: DisputeResolution, note?: string) {
    const booking = await this.bookings.internalResolveDispute(bookingId, resolution, note ?? null);
    await this.audit.record({
      actorId: adminUserId,
      action: 'dispute.resolved',
      entityType: 'Booking',
      entityId: bookingId,
      data: { resolution, note: note ?? null },
    });
    return booking;
  }
}
