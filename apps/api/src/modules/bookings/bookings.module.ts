import { Module } from '@nestjs/common';
import { CustomersModule } from '../customers/customers.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { BookingsController } from './api/bookings.controller';
import { BookingService } from './application/booking.service';
import { BOOKING_REPOSITORY } from './application/ports';
import { PrismaBookingRepository } from './infrastructure/prisma-booking.repository';

@Module({
  imports: [CustomersModule, NotificationsModule],
  controllers: [BookingsController],
  providers: [BookingService, { provide: BOOKING_REPOSITORY, useClass: PrismaBookingRepository }],
  exports: [BookingService],
})
export class BookingsModule {}
