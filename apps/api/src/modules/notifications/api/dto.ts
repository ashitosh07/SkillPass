import { NotificationChannel } from '@prisma/client';
import { z } from 'zod';

export const ListNotificationsQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
});
export type ListNotificationsQueryDto = z.infer<typeof ListNotificationsQuerySchema>;

export const SetPreferenceSchema = z.object({
  channel: z.nativeEnum(NotificationChannel),
  isEnabled: z.boolean(),
});
export type SetPreferenceDto = z.infer<typeof SetPreferenceSchema>;
