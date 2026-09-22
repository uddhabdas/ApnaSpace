import { z } from 'zod';

const e164ish = z
  .string()
  .min(10)
  .max(16)
  .regex(/^\+?[0-9]{10,15}$/);

export const loginSchema = z.object({
  identifier: z.string().min(3).max(255),
  password: z.string().min(8).max(128),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(16).optional(),
});

export const sendOtpSchema = z.object({
  mobile: e164ish,
});

export const verifyOtpSchema = z.object({
  mobile: e164ish,
  code: z.string().regex(/^[0-9]{6}$/),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type SendOtpInput = z.infer<typeof sendOtpSchema>;
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;

export * from './property';
export * from './resident';
export * from './kyc';
export * from './billing';
export * from './payments';
export * from './notifications';
export * from './platform';
export * from './subscriptions';
