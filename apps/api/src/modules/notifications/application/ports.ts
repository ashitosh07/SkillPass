import { Notification, NotificationChannel } from '@prisma/client';

export interface SendResult {
  status: 'SENT' | 'FAILED';
  providerRef?: string;
}

/** One adapter per channel (Firebase/FCM, SMS BSP, email, WhatsApp). Dev impls log. */
export interface INotificationChannel {
  readonly channel: NotificationChannel;
  send(userId: string, templateCode: string, payload: Record<string, unknown>): Promise<SendResult>;
}

export const NOTIFICATION_CHANNELS = Symbol('NOTIFICATION_CHANNELS');

export const NOTIFICATION_REPOSITORY = Symbol('NOTIFICATION_REPOSITORY');

export interface CreateNotificationData {
  userId: string;
  channel: NotificationChannel;
  templateCode: string;
  payload: Record<string, unknown>;
}

export interface INotificationRepository {
  create(data: CreateNotificationData): Promise<Notification>;
  markSent(id: string, providerRef?: string): Promise<void>;
  markFailed(id: string): Promise<void>;
  listForUser(userId: string, page: number, pageSize: number): Promise<{ items: Notification[]; total: number }>;
  markRead(userId: string, id: string): Promise<void>;
  getPreferences(userId: string): Promise<Record<string, boolean>>;
  setPreference(userId: string, channel: NotificationChannel, isEnabled: boolean): Promise<void>;
  getUserPhone(userId: string): Promise<string | null>;
}
