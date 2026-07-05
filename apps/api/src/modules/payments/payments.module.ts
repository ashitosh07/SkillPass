import { Module } from '@nestjs/common';
import { BookingsModule } from '../bookings/bookings.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { TrustModule } from '../trust/trust.module';
import { PaymentsController } from './api/payments.controller';
import { PaymentService } from './application/payment.service';
import { PAYMENT_GATEWAY, PAYMENT_REPOSITORY } from './application/ports';
import { DevPaymentGateway } from './infrastructure/dev-payment.gateway';
import { PrismaPaymentRepository } from './infrastructure/prisma-payment.repository';

@Module({
  imports: [BookingsModule, TrustModule, NotificationsModule],
  controllers: [PaymentsController],
  providers: [
    PaymentService,
    { provide: PAYMENT_REPOSITORY, useClass: PrismaPaymentRepository },
    { provide: PAYMENT_GATEWAY, useClass: DevPaymentGateway },
  ],
})
export class PaymentsModule {}
