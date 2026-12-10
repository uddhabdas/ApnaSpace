import { z } from 'zod';

export const upsertMenuSchema = z.object({
  mealPlanId: z.string().uuid(),
  dayOfWeek: z.number().int().min(0).max(6),
  meal: z.enum(['BREAKFAST', 'LUNCH', 'DINNER', 'SNACKS']),
  items: z.string().min(1).max(2000),
});

export const mealAttendanceSchema = z.object({
  residentId: z.string().uuid(),
  date: z.coerce.date(),
  meal: z.enum(['BREAKFAST', 'LUNCH', 'DINNER', 'SNACKS']),
  present: z.boolean().default(true),
});

export const messProcurementSchema = z.object({
  propertyId: z.string().uuid().optional(),
  expenseDate: z.coerce.date(),
  amountPaise: z.number().int().min(1),
  category: z.string().min(1).max(64),
  notes: z.string().max(500).optional(),
});

export const messOptInSchema = z.object({
  optedIn: z.boolean(),
});

export const createVisitorSchema = z.object({
  propertyId: z.string().uuid().optional(),
  hostResidentId: z.string().uuid().optional(),
  name: z.string().min(2).max(120),
  phone: z.string().min(10).max(16).optional(),
  purpose: z.string().max(200).optional(),
  visitedAt: z.coerce.date(),
  notes: z.string().max(500).optional(),
});

export const visitorQrActionSchema = z.object({
  qrToken: z.string().min(8).max(128),
});

export const createStaffSchema = z.object({
  mobile: z.string().min(10).max(16),
  email: z.string().email().optional(),
  fullName: z.string().min(2).max(120),
  role: z.enum(['PG_MANAGER', 'PG_STAFF']),
  password: z.string().min(8).max(128),
});

export const propertyExpenseSchema = z.object({
  propertyId: z.string().uuid(),
  category: z.string().min(1).max(64),
  amountPaise: z.number().int().min(1),
  expenseDate: z.coerce.date(),
  notes: z.string().max(500).optional(),
});

export const utilityReadingSchema = z.object({
  propertyId: z.string().uuid(),
  roomId: z.string().uuid(),
  meterType: z.enum(['ELECTRICITY', 'WATER']),
  readingValue: z.number().positive(),
  ratePaisePerUnit: z.number().int().min(0).optional(),
  readAt: z.coerce.date(),
});

export const propertyPlQuerySchema = z.object({
  propertyId: z.string().uuid(),
  from: z.coerce.date(),
  to: z.coerce.date(),
});

export type UpsertMenuInput = z.infer<typeof upsertMenuSchema>;
export type MealAttendanceInput = z.infer<typeof mealAttendanceSchema>;
export type MessProcurementInput = z.infer<typeof messProcurementSchema>;
export type CreateVisitorInput = z.infer<typeof createVisitorSchema>;
export type CreateStaffInput = z.infer<typeof createStaffSchema>;
export type PropertyExpenseInput = z.infer<typeof propertyExpenseSchema>;
export type UtilityReadingInput = z.infer<typeof utilityReadingSchema>;
export type MessOptInInput = z.infer<typeof messOptInSchema>;