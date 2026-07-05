import { z } from 'zod';

export const CreateCategorySchema = z.object({
  name: z.string().min(1).max(100),
  slug: z
    .string()
    .min(1)
    .max(100)
    .regex(/^[a-z0-9-]+$/, 'slug must be lowercase alphanumeric with hyphens'),
  iconKey: z.string().max(300).optional(),
});
export type CreateCategoryDto = z.infer<typeof CreateCategorySchema>;

export const CreateSkillSchema = z.object({
  categoryId: z.string().uuid(),
  name: z.string().min(1).max(120),
});
export type CreateSkillDto = z.infer<typeof CreateSkillSchema>;

export const CreateServiceSchema = z.object({
  categoryId: z.string().uuid(),
  name: z.string().min(1).max(150),
  description: z.string().max(1000).optional(),
});
export type CreateServiceDto = z.infer<typeof CreateServiceSchema>;

export const CreateRateCardSchema = z.object({
  serviceId: z.string().uuid(),
  city: z.string().min(1).max(80),
  baseLabour: z.number().nonnegative(),
  visitationFee: z.number().nonnegative().optional(),
  durationMin: z.number().int().positive().optional(),
});
export type CreateRateCardDto = z.infer<typeof CreateRateCardSchema>;

export const EstimateQuerySchema = z.object({
  city: z.string().min(1).max(80),
});
export type EstimateQueryDto = z.infer<typeof EstimateQuerySchema>;
