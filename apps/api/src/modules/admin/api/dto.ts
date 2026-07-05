import { OnboardingStatus } from '@prisma/client';
import { z } from 'zod';

export const WorkerStatusQuerySchema = z.object({
  status: z.nativeEnum(OnboardingStatus).default(OnboardingStatus.SUBMITTED),
});
export type WorkerStatusQueryDto = z.infer<typeof WorkerStatusQuerySchema>;

export const RejectWorkerSchema = z.object({ reason: z.string().max(500).optional() });
export type RejectWorkerDto = z.infer<typeof RejectWorkerSchema>;

export const ResolveDisputeSchema = z.object({
  resolution: z.enum(['COMPLETE_AND_PAY', 'CANCEL_AND_REFUND']),
  note: z.string().max(500).optional(),
});
export type ResolveDisputeDto = z.infer<typeof ResolveDisputeSchema>;

export const PageQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
});
export type PageQueryDto = z.infer<typeof PageQuerySchema>;

export const AuditLogQuerySchema = z.object({
  entityType: z.string().max(80).optional(),
  entityId: z.string().max(80).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
});
export type AuditLogQueryDto = z.infer<typeof AuditLogQuerySchema>;
