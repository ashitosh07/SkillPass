import { Injectable } from '@nestjs/common';
import { Notification, NotificationChannel, Prisma } from '@prisma/client';
import { PrismaService } from '../../../infra/prisma/prisma.service';
import { CreateNotificationData, INotificationRepository } from '../application/ports';

const ALL_CHANNELS = Object.values(NotificationChannel);

@Injectable()
export class PrismaNotificationRepository implements INotificationRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: CreateNotificationData): Promise<Notification> {
    return this.prisma.notification.create({
      data: {
        userId: data.userId,
        channel: data.channel,
        templateCode: data.templateCode,
        payload: data.payload as Prisma.InputJsonValue,
      },
    });
  }

  async markSent(id: string, providerRef?: string): Promise<void> {
    await this.prisma.notification.update({
      where: { id },
      data: { status: 'SENT', providerRef, sentAt: new Date() },
    });
  }

  async markFailed(id: string): Promise<void> {
    await this.prisma.notification.update({ where: { id }, data: { status: 'FAILED' } });
  }

  async listForUser(
    userId: string,
    page: number,
    pageSize: number,
  ): Promise<{ items: Notification[]; total: number }> {
    const [items, total] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.notification.count({ where: { userId } }),
    ]);
    return { items, total };
  }

  async markRead(userId: string, id: string): Promise<void> {
    await this.prisma.notification.updateMany({
      where: { id, userId },
      data: { status: 'READ', readAt: new Date() },
    });
  }

  async getPreferences(userId: string): Promise<Record<string, boolean>> {
    const rows = await this.prisma.notificationPreference.findMany({ where: { userId } });
    const map = new Map(rows.map((r) => [r.channel, r.isEnabled]));
    const result: Record<string, boolean> = {};
    for (const channel of ALL_CHANNELS) {
      result[channel] = map.get(channel) ?? true;
    }
    return result;
  }

  async setPreference(userId: string, channel: NotificationChannel, isEnabled: boolean): Promise<void> {
    await this.prisma.notificationPreference.upsert({
      where: { userId_channel: { userId, channel } },
      update: { isEnabled },
      create: { userId, channel, isEnabled },
    });
  }

  async getUserPhone(userId: string): Promise<string | null> {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { phoneE164: true } });
    return user?.phoneE164 ?? null;
  }
}
