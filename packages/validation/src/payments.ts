import { z } from 'zod';

export const initiatePaymentSchema = z.object({
  amountPaise: z.number().int().min(1),
  idempotencyKey: z.string().min(1).max(200).optional(),
});

export const recordManualPaymentSchema = z.object({
  invoiceId: z.string().uuid(),
  residentId: z.string().uuid().optional(),
  amountPaise: z.number().int().min(1),
  method: z.enum(['UPI', 'CASH', 'BANK_TRANSFER', 'OTHER']),
  reference: z.string().min(1).max(200).optional(),
  receivedAt: z.coerce.date().optional(),
  notes: z.string().min(1).max(2000).optional(),
});

export const paymentListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z
    .enum([
      'CREATED',
      'INITIATED',
      'PENDING',
      'SUCCESS',
      'FAILED',
      'EXPIRED',
      'CANCELLED',
      'REFUNDED',
      'PARTIALLY_REFUNDED',
    ])
    .optional(),
  method: z.enum(['ONLINE', 'UPI', 'CASH', 'BANK_TRANSFER', 'OTHER']).optional(),
  invoiceId: z.string().uuid().optional(),
  residentId: z.string().uuid().optional(),
  fromDate: z.coerce.date().optional(),
  toDate: z.coerce.date().optional(),
  search: z.string().max(100).optional(),
});

export const stubSimulatePaymentSchema = z.object({
  outcome: z.enum(['SUCCESS', 'FAILED', 'EXPIRED']),
  failureReason: z.string().min(1).max(500).optional(),
});

export const createRefundSchema = z.object({
  paymentId: z.string().uuid(),
  amountPaise: z.number().int().min(1),
  reason: z.string().min(1).max(500).optional(),
  notes: z.string().min(1).max(2000).optional(),
});

export const webhookHeaderSchema = z.object({}).passthrough();

export type InitiatePaymentInput = z.infer<typeof initiatePaymentSchema>;
export type RecordManualPaymentInput = z.infer<typeof recordManualPaymentSchema>;
export type PaymentListQuery = z.infer<typeof paymentListQuerySchema>;
export type StubSimulatePaymentInput = z.infer<typeof stubSimulatePaymentSchema>;
export type CreateRefundInput = z.infer<typeof createRefundSchema>;
