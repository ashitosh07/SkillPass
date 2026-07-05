import { PaymentMethod } from '@prisma/client';
import { z } from 'zod';
import { PaginationQuerySchema } from '../../../common/pagination/pagination.schema';

export const PaymentIntentSchema = z.object({
  method: z.nativeEnum(PaymentMethod),
});
export type PaymentIntentDto = z.infer<typeof PaymentIntentSchema>;

export const PayoutsQuerySchema = PaginationQuerySchema;
export type PayoutsQueryDto = z.infer<typeof PayoutsQuerySchema>;
