import { Inject, Injectable, Logger } from '@nestjs/common';
import { NotificationChannel } from '@prisma/client';
import { renderTemplate } from '../application/templates';
import {
  INotificationChannel,
  INotificationRepository,
  NOTIFICATION_REPOSITORY,
  SendResult,
} from '../application/ports';

/** Dev SMS adapter — logs instead of calling a BSP (Gupshup/Twilio). */
@Injectable()
export class DevSmsChannel implements INotificationChannel {
  readonly channel = NotificationChannel.SMS;
  private readonly logger = new Logger('SmsChannel');

  constructor(@Inject(NOTIFICATION_REPOSITORY) private readonly repo: INotificationRepository) {}

  async send(userId: string, templateCode: string, payload: Record<string, unknown>): Promise<SendResult> {
    const phone = await this.repo.getUserPhone(userId);
    this.logger.log(`[DEV SMS] to=${phone ?? userId} :: ${renderTemplate(templateCode, payload)}`);
    return { status: 'SENT', providerRef: `dev-sms-${Date.now()}` };
  }
}
