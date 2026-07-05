import { z } from 'zod';

const E164 = /^\+[1-9]\d{7,14}$/;

export const RequestOtpSchema = z.object({
  phone: z.string().regex(E164, 'phone must be E.164 format, e.g. +919876543210'),
});
export type RequestOtpDto = z.infer<typeof RequestOtpSchema>;

export const VerifyOtpSchema = z.object({
  requestId: z.string().min(1),
  phone: z.string().regex(E164, 'phone must be E.164 format'),
  code: z.string().regex(/^\d{4,8}$/, 'code must be 4-8 digits'),
  deviceInfo: z.string().max(256).optional(),
});
export type VerifyOtpDto = z.infer<typeof VerifyOtpSchema>;

export const GoogleLoginSchema = z.object({
  idToken: z.string().min(1),
  deviceInfo: z.string().max(256).optional(),
});
export type GoogleLoginDto = z.infer<typeof GoogleLoginSchema>;

export const RefreshSchema = z.object({
  refreshToken: z.string().min(1),
  deviceInfo: z.string().max(256).optional(),
});
export type RefreshDto = z.infer<typeof RefreshSchema>;

export const LogoutSchema = z.object({
  refreshToken: z.string().min(1),
});
export type LogoutDto = z.infer<typeof LogoutSchema>;

export const ConsentSchema = z.object({
  purpose: z.string().min(1).max(80),
  granted: z.boolean(),
  policyVersion: z.string().min(1).max(20),
});
export type ConsentDto = z.infer<typeof ConsentSchema>;
