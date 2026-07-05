import { z } from 'zod';

export const CreateReviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(1000).optional(),
  mediaKeys: z.array(z.string().max(500)).max(10).optional(),
});
export type CreateReviewDto = z.infer<typeof CreateReviewSchema>;
