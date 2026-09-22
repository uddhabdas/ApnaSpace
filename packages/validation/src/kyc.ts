import { z } from 'zod';

export const KYC_CONSENT_VERSION = 'kyc-consent-v1';

export const kycConsentSchema = z.object({
  consentVersion: z.string().min(1).max(64).default(KYC_CONSENT_VERSION),
  accepted: z.literal(true),
});

export const kycStartSchema = z.object({
  consentVersion: z.string().min(1).max(64).default(KYC_CONSENT_VERSION),
  accepted: z.literal(true),
});

export const kycWebhookSchema = z.object({
  providerReferenceId: z.string().min(1).max(200),
  status: z.enum(['IN_PROGRESS', 'VERIFIED', 'FAILED', 'EXPIRED']),
  failureReason: z.string().max(500).optional(),
});

export type KycConsentInput = z.infer<typeof kycConsentSchema>;
export type KycStartInput = z.infer<typeof kycStartSchema>;
export type KycWebhookInput = z.infer<typeof kycWebhookSchema>;
