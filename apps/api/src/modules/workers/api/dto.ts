import { KycKind, MediaType } from '@prisma/client';
import { z } from 'zod';

export const RegisterWorkerSchema = z.object({
  headline: z.string().min(1).max(160).optional(),
  serviceRadiusKm: z.number().int().min(1).max(100).optional(),
});
export type RegisterWorkerDto = z.infer<typeof RegisterWorkerSchema>;

export const UpdateProfileSchema = z.object({
  headline: z.string().max(160).optional(),
  bio: z.string().max(2000).optional(),
  yearsExperience: z.number().int().min(0).max(60).optional(),
  hourlyRate: z.number().nonnegative().optional(),
  serviceRadiusKm: z.number().int().min(1).max(100).optional(),
  isAvailable: z.boolean().optional(),
  baseLat: z.number().min(-90).max(90).optional(),
  baseLng: z.number().min(-180).max(180).optional(),
  languages: z.array(z.string().min(1).max(20)).max(10).optional(),
});
export type UpdateProfileDto = z.infer<typeof UpdateProfileSchema>;

export const SubmitKycSchema = z.object({
  kind: z.nativeEnum(KycKind),
  value: z.string().min(1).max(64),
});
export type SubmitKycDto = z.infer<typeof SubmitKycSchema>;

export const AddSkillSchema = z.object({
  skillId: z.string().uuid(),
});
export type AddSkillDto = z.infer<typeof AddSkillSchema>;

export const SetAvailabilitySchema = z.object({
  slots: z
    .array(
      z.object({
        dayOfWeek: z.number().int().min(0).max(6),
        startMin: z.number().int().min(0).max(1439),
        endMin: z.number().int().min(1).max(1440),
      }),
    )
    .max(50),
});
export type SetAvailabilityDto = z.infer<typeof SetAvailabilitySchema>;

export const AddPortfolioSchema = z.object({
  mediaKey: z.string().min(1).max(500),
  mediaType: z.nativeEnum(MediaType).optional(),
  caption: z.string().max(300).optional(),
});
export type AddPortfolioDto = z.infer<typeof AddPortfolioSchema>;
