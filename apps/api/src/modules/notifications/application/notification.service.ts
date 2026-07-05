import { Inject, Injectable, Logger } from '@nestjs/common';
import { Notification, NotificationChannel } from '@prisma/client';
import {
  INotificationChannel,
  INotificationRepository,
  NOTIFICATION_CHANNELS,
  NOTIFICATION_REPOSITORY,
} from './ports';

export interface NotificationView {
  id: string;
  channel: string;
  templateCode: string;
  payload: Record<string, unknown>;
  status: string;
  createdAt: Date;
}

export interface NotificationPage {
  items: NotificationView[];
  page: number;
  pageSize: number;
  total: number;
}

const toView = (n: Notification): NotificationView => ({
  id: n.id,
  channel: n.channel,
  templateCode: n.templateCode,
  payload: n.payload as Record<string, unknown>,
  status: n.status,
  createdAt: n.createdAt,
});

/**
 * Fans a domain event out to every enabled channel for a user. Always records
 * an IN_APP entry (that IS the in-app notification center); best-effort dispatches
 * to external channels (push/SMS/...) behind their own adapters.
 */
@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    @Inject(NOTIFICATION_REPOSITORY) private readonly repo: INotificationRepository,
    @Inject(NOTIFICATION_CHANNELS) private readonly channels: INotificationChannel[],
  ) {}

  async notify(userId: string, templateCode: string, payload: Record<string, unknown>): Promise<void> {
    // In-app: the stored row is the delivery.
    const inApp = await this.repo.create({ userId, channel: NotificationChannel.IN_APP, templateCode, payload });
    await this.repo.markSent(inApp.id);

    const prefs = await this.repo.getPreferences(userId);

    for (const adapter of this.channels) {
      if (prefs[adapter.channel] === false) continue; // explicit opt-out

      const record = await this.repo.create({ userId, channel: adapter.channel, templateCode, payload });
      try {
        const result = await adapter.send(userId, templateCode, payload);
        if (result.status === 'SENT') {
          await this.repo.markSent(record.id, result.providerRef);
        } else {
          await this.repo.markFailed(record.id);
        }
      } catch (err) {
        this.logger.warn(`channel ${adapter.channel} failed for user ${userId}: ${String(err)}`);
        await this.repo.markFailed(record.id);
      }
    }
  }

  async list(userId: string, page: number, pageSize: number): Promise<NotificationPage> {
    const { items, total } = await this.repo.listForUser(userId, page, pageSize);
    return { items: items.map(toView), page, pageSize, total };
  }

  async markRead(userId: string, id: string): Promise<void> {
    await this.repo.markRead(userId, id);
  }

  getPreferences(userId: string): Promise<Record<string, boolean>> {
    return this.repo.getPreferences(userId);
  }

  setPreference(userId: string, channel: NotificationChannel, isEnabled: boolean): Promise<void> {
    return this.repo.setPreference(userId, channel, isEnabled);
  }
}
