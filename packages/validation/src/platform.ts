import { z } from 'zod';

export const tenantStatusSchema = z.enum([
  'PROVISIONING',
  'ACTIVE',
  'SUSPENDED',
  'DEACTIVATED',
]);
export type TenantStatus = z.infer<typeof tenantStatusSchema>;

export const tenantVisibilitySchema = z.enum([
  'PUBLIC',
  'UNLISTED',
  'SUSPENDED',
]);
export type TenantVisibility = z.infer<typeof tenantVisibilitySchema>;

export const createTenantSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  slug: z
    .string()
    .min(2, 'Slug must be at least 2 characters')
    .max(50)
    .regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  city: z.string().min(2, 'City is required').default('Bengaluru'),
  owner: z.object({
    name: z.string().min(2, 'Owner name is required'),
    email: z.string().email('Valid owner email is required'),
    mobile: z.string().regex(/^\+[1-9]\d{9,14}$/, 'Owner mobile must be E.164 (e.g. +919876543210)'),
    password: z.string().min(8, 'Password must be at least 8 characters').optional(),
  }),
  address: z.string().optional(),
  locality: z.string().optional(),
  state: z.string().optional(),
  pincode: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  startingPricePaise: z.number().int().nonnegative().optional(),
  genderPolicy: z.enum(['MEN', 'WOMEN', 'COED', 'ALL']).optional().default('COED'),
  customUrl: z.string().url('Invalid custom URL').optional(),
  status: tenantStatusSchema.optional().default('ACTIVE'),
});
export type CreateTenantInput = z.infer<typeof createTenantSchema>;

export const updateTenantSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  status: tenantStatusSchema.optional(),
  ownerId: z.string().uuid().optional(),
});
export type UpdateTenantInput = z.infer<typeof updateTenantSchema>;

export const tenantListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: tenantStatusSchema.optional(),
  city: z.string().optional(),
  search: z.string().optional(),
  sortBy: z.enum(['name', 'slug', 'status', 'createdAt']).optional().default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
});
export type TenantListQuery = z.infer<typeof tenantListQuerySchema>;

export const updatePublicProfileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  slug: z
    .string()
    .min(2)
    .max(50)
    .regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens')
    .optional(),
  shortDescription: z.string().max(250).optional().nullable(),
  description: z.string().max(5000).optional().nullable(),
  visibility: tenantVisibilitySchema.optional(),
  customUrl: z
    .string()
    .trim()
    .refine(
      (val) => !val || /^https?:\/\/[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(\/.*)?$/.test(val),
      'Must be a valid HTTP/HTTPS URL',
    )
    .optional()
    .nullable(),
  genderPolicy: z.enum(['MEN', 'WOMEN', 'COED', 'ALL']).optional().nullable(),
  foodIncluded: z.boolean().optional(),
  foodType: z.enum(['VEG', 'NON_VEG', 'BOTH', 'NONE']).optional().nullable(),
  startingPricePaise: z.number().int().nonnegative().optional().nullable(),
  minPricePaise: z.number().int().nonnegative().optional().nullable(),
  maxPricePaise: z.number().int().nonnegative().optional().nullable(),
  roomTypes: z.array(z.string()).optional().nullable(),
  amenities: z.array(z.string()).optional().nullable(),
  rules: z.array(z.string()).optional().nullable(),
  photos: z.array(z.string().url()).optional().nullable(),
  coverImageUrl: z.string().url().optional().nullable(),
  logoUrl: z.string().url().optional().nullable(),
  contactPhone: z.string().optional().nullable(),
  contactEmail: z.string().email().optional().nullable(),
  address: z.string().optional().nullable(),
  locality: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  state: z.string().optional().nullable(),
  pincode: z.string().optional().nullable(),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  locationAccuracy: z.string().optional().nullable(),
});
export type UpdatePublicProfileInput = z.infer<typeof updatePublicProfileSchema>;

export const publicDiscoveryQuerySchema = z.object({
  city: z.string().optional(),
  locality: z.string().optional(),
  search: z.string().optional(),
  genderPolicy: z.string().optional(),
  foodIncluded: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .transform((val) => val === true || val === 'true')
    .optional(),
  minPrice: z.coerce.number().optional(),
  maxPrice: z.coerce.number().optional(),
  roomType: z.string().optional(),
  amenities: z.union([z.string(), z.array(z.string())]).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  radiusKm: z.coerce.number().min(0.5).max(100).default(15),
  sortBy: z
    .enum(['NEAREST', 'PRICE_LOW_TO_HIGH', 'PRICE_HIGH_TO_LOW', 'RECENTLY_ADDED'])
    .default('RECENTLY_ADDED'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});
export type PublicDiscoveryQuery = z.infer<typeof publicDiscoveryQuerySchema>;
