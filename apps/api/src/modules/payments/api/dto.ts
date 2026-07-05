import { PaymentMethod } from '@prisma/client';
import { z } from 'zod';

export const PaymentIntentSchema = z.object({
  method: z.nativeEnum(PaymentMethod),
});
export type PaymentIntentDto = z.infer<typeof PaymentIntentSchema>;
