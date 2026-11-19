import { z } from 'zod';

export const planEntitlementSchema = z.object({
  featureKey: z.string().min(2),
  valueType: z.enum(['BOOLEAN', 'INTEGER']).default('BOOLEAN'),
  intValue: z.number().int().nonnegative().optional().nullable(),
  boolValue: z.boolean().optional().nullable(),
});

export const createPlanSchema = z.object({
  name: z.string().min(2).max(100),
  slug: z
    .string()
    .min(2)
    .max(50)
    .regex(/^[a-z0-9-]+$/, 'Slug must be lower-case alphanumeric with dashes'),
  description: z.string().max(500).optional(),
  monthlyPricePaise: z.number().int().nonnegative(),
  yearlyPricePaise: z.number().int().nonnegative(),
  currency: z.string().default('INR'),
  displayOrder: z.number().int().nonnegative().default(0),
  trialDays: z.number().int().min(0).max(90).default(14),
  active: z.boolean().default(true),
  entitlements: z.array(planEntitlementSchema).optional(),
});

export const updatePlanSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  description: z.string().max(500).optional().nullable(),
  monthlyPricePaise: z.number().int().nonnegative().optional(),
  yearlyPricePaise: z.number().int().nonnegative().optional(),
  currency: z.string().optional(),
  displayOrder: z.number().int().nonnegative().optional(),
  trialDays: z.number().int().min(0).max(90).optional(),
  active: z.boolean().optional(),
  entitlements: z.array(planEntitlementSchema).optional(),
});

export const createSubscriptionSchema = z.object({
  planId: z.string().min(1),
  billingCycle: z.enum(['MONTHLY', 'YEARLY']).default('MONTHLY'),
  couponCode: z.string().optional(),
});

export const upgradeSubscriptionSchema = z.object({
  targetPlanId: z.string().min(1).optional(),
  newPlanId: z.string().min(1).optional(),
  billingCycle: z.enum(['MONTHLY', 'YEARLY']).optional(),
  couponCode: z.string().optional(),
}).refine((data) => Boolean(data.targetPlanId || data.newPlanId), {
  message: 'targetPlanId or newPlanId is required',
});

export const downgradeSubscriptionSchema = z.object({
  targetPlanId: z.string().min(1).optional(),
  newPlanId: z.string().min(1).optional(),
}).refine((data) => Boolean(data.targetPlanId || data.newPlanId), {
  message: 'targetPlanId or newPlanId is required',
});

export const initiateSubscriptionPaymentSchema = z.object({
  invoiceId: z.string().min(1),
  paymentMethod: z.enum(['ONLINE', 'UPI', 'BANK_TRANSFER']).default('ONLINE').optional(),
  gateway: z.string().optional(),
  couponCode: z.string().optional(),
});

export const verifySubscriptionPaymentSchema = z.object({
  paymentId: z.string().optional(),
  providerPaymentId: z.string().min(1),
  providerOrderId: z.string().optional(),
  providerSignature: z.string().optional(),
});

export const createCouponSchema = z.object({
  code: z
    .string()
    .min(3)
    .max(30)
    .regex(/^[A-Z0-9_-]+$/, 'Coupon code must be uppercase alphanumeric'),
  name: z.string().optional(),
  type: z.enum(['PERCENTAGE', 'FIXED']).optional(),
  discountType: z.enum(['PERCENTAGE', 'FIXED']).optional(),
  value: z.number().int().positive().optional(),
  discountValue: z.number().int().positive().optional(),
  validFrom: z.string().or(z.date()).transform((val) => new Date(val)).optional(),
  validUntil: z.string().or(z.date()).transform((val) => new Date(val)).optional(),
  maxRedemptions: z.number().int().positive().default(100),
  applicablePlanIds: z.array(z.string()).optional(),
  active: z.boolean().default(true),
});

export const updateCouponSchema = z.object({
  name: z.string().optional(),
  type: z.enum(['PERCENTAGE', 'FIXED']).optional(),
  discountType: z.enum(['PERCENTAGE', 'FIXED']).optional(),
  value: z.number().int().positive().optional(),
  discountValue: z.number().int().positive().optional(),
  validFrom: z.string().or(z.date()).transform((val) => new Date(val)).optional(),
  validUntil: z.string().or(z.date()).transform((val) => new Date(val)).optional(),
  maxRedemptions: z.number().int().positive().optional(),
  applicablePlanIds: z.array(z.string()).optional(),
  active: z.boolean().optional(),
});

export const validateCouponSchema = z.object({
  code: z.string().min(1),
  planId: z.string().optional(),
  amountPaise: z.number().int().nonnegative().optional(),
});

export const manualSubscriptionActionSchema = z.object({
  action: z.enum([
    'EXTEND',
    'EXTEND_TRIAL',
    'GRANT_TRIAL',
    'CHANGE_STATUS',
    'CHANGE_PLAN',
  ]),
  days: z.number().int().positive().optional(),
  extensionDays: z.number().int().positive().optional(),
  status: z
    .enum([
      'TRIAL',
      'ACTIVE',
      'PAST_DUE',
      'GRACE_PERIOD',
      'SUSPENDED',
      'CANCELLED',
      'EXPIRED',
    ])
    .optional(),
  planId: z.string().optional(),
  reason: z.string().max(500).optional(),
});

export const subscriptionListQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  search: z.string().optional(),
  planId: z.string().optional(),
  status: z
    .enum([
      'TRIAL',
      'ACTIVE',
      'PAST_DUE',
      'GRACE_PERIOD',
      'SUSPENDED',
      'CANCELLED',
      'EXPIRED',
    ])
    .optional(),
  billingCycle: z.enum(['MONTHLY', 'YEARLY']).optional(),
});

export type CreatePlanInput = z.infer<typeof createPlanSchema>;
export type UpdatePlanInput = z.infer<typeof updatePlanSchema>;
export type CreateSubscriptionInput = z.infer<typeof createSubscriptionSchema>;
export type UpgradeSubscriptionInput = z.infer<typeof upgradeSubscriptionSchema>;
export type DowngradeSubscriptionInput = z.infer<typeof downgradeSubscriptionSchema>;
export type InitiateSubscriptionPaymentInput = z.infer<typeof initiateSubscriptionPaymentSchema>;
export type VerifySubscriptionPaymentInput = z.infer<typeof verifySubscriptionPaymentSchema>;
export type CreateCouponInput = z.infer<typeof createCouponSchema>;
export type UpdateCouponInput = z.infer<typeof updateCouponSchema>;
export type ValidateCouponInput = z.infer<typeof validateCouponSchema>;
export type ManualSubscriptionActionInput = z.infer<typeof manualSubscriptionActionSchema>;
export type SubscriptionListQuery = z.infer<typeof subscriptionListQuerySchema>;
