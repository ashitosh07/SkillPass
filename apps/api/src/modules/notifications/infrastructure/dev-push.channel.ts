import { Injectable, Logger } from '@nestjs/common';
import { NotificationChannel } from '@prisma/client';
import { renderTemplate } from '../application/templates';
import { INotificationChannel, SendResult } from '../application/ports';

/** Dev push adapter — logs instead of calling FCM. Same interface, swap later. */
@Injectable()
export class DevPushChannel implements INotificationChannel {
  readonly channel = NotificationChannel.PUSH;
  private readonly logger = new Logger('PushChannel');

  async send(userId: string, templateCode: string, payload: Record<string, unknown>): Promise<SendResult> {
    this.logger.log(`[DEV PUSH] to=${userId} :: ${renderTemplate(templateCode, payload)}`);
    return { status: 'SENT', providerRef: `dev-push-${Date.now()}` };
  }
}
