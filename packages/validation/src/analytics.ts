import { z } from 'zod';

export const eventEnvelopeSchema = z.object({
  event_id: z.string().uuid(),
  event_type: z.string().min(3),
  event_version: z.number().int().positive().default(1),
  tenant_id: z.string().min(1),
  aggregate_id: z.string().min(1),
  aggregate_version: z.number().int().nonnegative().default(1),
  occurred_at: z.string().datetime(),
  produced_at: z.string().datetime(),
  correlation_id: z.string().optional().nullable(),
  payload: z.record(z.any()),
});

export type EventEnvelope = z.infer<typeof eventEnvelopeSchema>;

export const anomalySignalTypeSchema = z.enum([
  'OCCUPANCY_DROP',
  'COLLECTION_GAP',
  'FOOD_PER_HEAD',
  'CHECKOUT_BACKLOG',
  'OVERDUE_CLUSTER',
]);

export type AnomalySignalType = z.infer<typeof anomalySignalTypeSchema>;

export const anomalySeveritySchema = z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);
export type AnomalySeverity = z.infer<typeof anomalySeveritySchema>;

export const resolveAnomalySchema = z.object({
  resolved: z.boolean().default(true),
  notes: z.string().max(500).optional(),
});

export type ResolveAnomalyInput = z.infer<typeof resolveAnomalySchema>;

