import { z } from 'zod';

export const createRentPlanSchema = z.object({
  name: z.string().min(1).max(200),
  rentPaise: z.number().int().min(0),
  depositPaise: z.number().int().min(0),
  cycle: z.enum(['MONTHLY']).default('MONTHLY'),
});

export const updateRentPlanSchema = createRentPlanSchema.partial();

export const updateStayTermsSchema = z.object({
  rentPaise: z.number().int().min(0).optional(),
  depositPaise: z.number().int().min(0).optional(),
  rentPlanId: z.string().uuid().nullable().optional(),
  expectedCheckout: z.coerce.date().nullable().optional(),
});

export const generateInvoiceSchema = z.object({
  /** Anchor date for the billing period (defaults to today / expected check-in). */
  asOf: z.coerce.date().optional(),
  /** Include security deposit line on first invoice for the stay (default true). */
  includeDeposit: z.boolean().default(true),
  /** Prorate rent for partial first period (default true). */
  prorate: z.boolean().default(true),
});

export const cancelInvoiceSchema = z.object({
  reason: z.string().min(1).max(500).optional(),
});

export const invoiceListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z
    .enum(['DRAFT', 'ISSUED', 'PARTIALLY_PAID', 'PAID', 'OVERDUE', 'CANCELLED'])
    .optional(),
  stayId: z.string().uuid().optional(),
  residentId: z.string().uuid().optional(),
  search: z.string().max(100).optional(),
});

export type CreateRentPlanInput = z.infer<typeof createRentPlanSchema>;
export type UpdateRentPlanInput = z.infer<typeof updateRentPlanSchema>;
export type UpdateStayTermsInput = z.infer<typeof updateStayTermsSchema>;
export type GenerateInvoiceInput = z.infer<typeof generateInvoiceSchema>;
export type CancelInvoiceInput = z.infer<typeof cancelInvoiceSchema>;
