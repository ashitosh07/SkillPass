import { JobPhase } from '@prisma/client';
import { z } from 'zod';
import { PaginationQuerySchema } from '../../../common/pagination/pagination.schema';

export const CreateBookingSchema = z.object({
  serviceId: z.string().uuid(),
  addressId: z.string().uuid(),
  workerId: z.string().uuid(),
  scheduledFor: z.string().datetime().optional(),
  notes: z.string().max(500).optional(),
  estimatedTotal: z.number().nonnegative().optional(),
});
export type CreateBookingDto = z.infer<typeof CreateBookingSchema>;

export const CancelSchema = z.object({ reason: z.string().max(300).optional() });
export type CancelDto = z.infer<typeof CancelSchema>;

export const DisputeSchema = z.object({ reason: z.string().max(300).optional() });
export type DisputeDto = z.infer<typeof DisputeSchema>;

export const RejectSchema = z.object({ reason: z.string().max(300).optional() });
export type RejectDto = z.infer<typeof RejectSchema>;

export const VerifyStartOtpSchema = z.object({ code: z.string().regex(/^\d{4,8}$/) });
export type VerifyStartOtpDto = z.infer<typeof VerifyStartOtpSchema>;

export const AddPhotoSchema = z.object({
  phase: z.nativeEnum(JobPhase),
  mediaKey: z.string().min(1).max(500),
  geoLat: z.number().min(-90).max(90).optional(),
  geoLng: z.number().min(-180).max(180).optional(),
});
export type AddPhotoDto = z.infer<typeof AddPhotoSchema>;

export const CompleteSchema = z.object({ finalTotal: z.number().nonnegative().optional() });
export type CompleteDto = z.infer<typeof CompleteSchema>;

export const ListBookingsQuerySchema = PaginationQuerySchema.extend({
  role: z.enum(['customer', 'worker']).default('customer'),
});
export type ListBookingsQueryDto = z.infer<typeof ListBookingsQuerySchema>;
