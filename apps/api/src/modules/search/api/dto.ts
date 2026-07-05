import { z } from 'zod';

export const SearchQuerySchema = z.object({
  category: z.string().max(100).optional(),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radiusKm: z.coerce.number().positive().max(100).default(10),
  maxPrice: z.coerce.number().nonnegative().optional(),
  availableNow: z
    .string()
    .optional()
    .transform((v) => v === 'true'),
  language: z.string().max(20).optional(),
  sort: z.enum(['distance', 'price', '-price', 'trust']).default('distance'),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
});
export type SearchQueryDto = z.infer<typeof SearchQuerySchema>;
