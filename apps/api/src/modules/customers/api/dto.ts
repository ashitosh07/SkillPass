import { z } from 'zod';

export const AddAddressSchema = z.object({
  label: z.string().min(1).max(40),
  line1: z.string().min(1).max(200),
  line2: z.string().max(200).optional(),
  city: z.string().min(1).max(80),
  pincode: z.string().regex(/^\d{6}$/, 'pincode must be 6 digits'),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  isDefault: z.boolean().optional(),
});
export type AddAddressDto = z.infer<typeof AddAddressSchema>;
