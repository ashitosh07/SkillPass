import { Module } from '@nestjs/common';
import { NotificationsController } from './api/notifications.controller';
import { NotificationService } from './application/notification.service';
import { NOTIFICATION_CHANNELS, NOTIFICATION_REPOSITORY } from './application/ports';
import { DevPushChannel } from './infrastructure/dev-push.channel';
import { DevSmsChannel } from './infrastructure/dev-sms.channel';
import { PrismaNotificationRepository } from './infrastructure/prisma-notification.repository';

@Module({
  controllers: [NotificationsController],
  providers: [
    NotificationService,
    DevPushChannel,
    DevSmsChannel,
    { provide: NOTIFICATION_REPOSITORY, useClass: PrismaNotificationRepository },
    {
      provide: NOTIFICATION_CHANNELS,
      useFactory: (push: DevPushChannel, sms: DevSmsChannel) => [push, sms],
      inject: [DevPushChannel, DevSmsChannel],
    },
  ],
  exports: [NotificationService],
})
export class NotificationsModule {}
