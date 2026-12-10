import { z } from 'zod';

export const createPlatformCitySchema = z.object({
  name: z.string().min(2).max(120),
  state: z.string().max(120).optional(),
  country: z.string().length(2).optional().default('IN'),
  sortOrder: z.number().int().min(0).max(9999).optional(),
  active: z.boolean().optional(),
});

export const updatePlatformCitySchema = z.object({
  name: z.string().min(2).max(120).optional(),
  state: z.string().max(120).optional().nullable(),
  sortOrder: z.number().int().min(0).max(9999).optional(),
  active: z.boolean().optional(),
});

export type CreatePlatformCityInput = z.infer<typeof createPlatformCitySchema>;
export type UpdatePlatformCityInput = z.infer<typeof updatePlatformCitySchema>;