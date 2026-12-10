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

export const verifyOtpSchema = z
  .object({
    mobile: e164ish,
    code: z.string().regex(/^[0-9]{6}$/).optional(),
    otp: z.string().regex(/^[0-9]{6}$/).optional(),
  })
  .transform((data) => ({
    mobile: data.mobile,
    code: data.code ?? data.otp ?? '',
  }))
  .refine((data) => /^[0-9]{6}$/.test(data.code), {
    message: 'Verification code must be 6 digits',
    path: ['code'],
  });

export const forgotPasswordSchema = z.object({
  identifier: z.string().min(3).max(255),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(16).max(255),
  newPassword: z.string().min(8).max(128),
});

export const residentGoogleSchema = z.object({
  idToken: z.string().min(64).max(4096),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type SendOtpInput = z.infer<typeof sendOtpSchema>;
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ResidentGoogleInput = z.infer<typeof residentGoogleSchema>;

export * from './property';
export * from './resident';
export * from './kyc';
export * from './billing';
export * from './payments';
export * from './notifications';
export * from './platform';
export * from './subscriptions';
export * from './analytics';
export * from './compliance';
export * from './operations';
export * from './growth';
export * from './cities';
