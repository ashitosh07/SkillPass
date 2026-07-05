import { z } from 'zod';

/** Shared page/pageSize query params — extend with `.merge(...)` for endpoint-specific filters. */
export const PaginationQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
});
export type PaginationQueryDto = z.infer<typeof PaginationQuerySchema>;
