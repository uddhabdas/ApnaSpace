import { z } from 'zod';

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().max(200).optional(),
  status: z.string().optional(),
});

const basePropertySchema = z.object({
  name: z.string().min(2).max(200),
  displayName: z.string().min(2).max(200).optional(),
  slug: z
    .string()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .optional(),
  address: z.string().max(500).optional(),
  city: z.string().max(120).optional(),
  state: z.string().max(120).optional(),
  pincode: z.string().max(20).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  description: z.string().max(5000).optional(),
  contactPhone: z.string().max(32).optional(),
  contactEmail: z.string().email().optional(),
});

export const createPropertySchema = basePropertySchema.transform((val) => ({
  ...val,
  slug:
    val.slug ||
    val.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') ||
    'property',
}));

export const updatePropertySchema = basePropertySchema.partial().omit({ slug: true }).extend({
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
});

export const createBuildingSchema = z.object({
  name: z.string().min(1).max(200),
  code: z
    .string()
    .min(1)
    .max(40)
    .regex(/^[A-Za-z0-9_-]+$/),
  numberOfFloors: z.number().int().min(0).max(200).optional(),
});

export const updateBuildingSchema = createBuildingSchema.partial().extend({
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
});

export const createFloorSchema = z.object({
  name: z.string().min(1).max(120),
  number: z.number().int().min(-5).max(200),
  displayOrder: z.number().int().min(0).max(1000).optional(),
});

export const updateFloorSchema = createFloorSchema.partial().extend({
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
});

export const createRoomSchema = z.object({
  number: z.string().min(1).max(40),
  roomKind: z.enum(['SINGLE', 'DOUBLE', 'TRIPLE', 'FOUR_BED', 'CUSTOM']).default('CUSTOM'),
  capacity: z.number().int().min(1).max(50),
  monthlyRentPaise: z.number().int().min(0).default(0),
  securityDepositPaise: z.number().int().min(0).default(0),
  description: z.string().max(2000).optional(),
});

export const updateRoomSchema = createRoomSchema.partial().extend({
  status: z.enum(['ACTIVE', 'INACTIVE', 'MAINTENANCE', 'BLOCKED']).optional(),
});

export const createBedSchema = z.object({
  label: z.string().min(1).max(20),
  bedNumber: z.string().min(1).max(40).optional(),
  status: z.enum(['AVAILABLE', 'OCCUPIED', 'RESERVED', 'MAINTENANCE', 'BLOCKED']).default('AVAILABLE'),
});

export const updateBedSchema = createBedSchema.partial();

export const bedFilterSchema = paginationSchema.extend({
  propertyId: z.string().uuid().optional(),
  buildingId: z.string().uuid().optional(),
  floorId: z.string().uuid().optional(),
  roomId: z.string().uuid().optional(),
  status: z.enum(['AVAILABLE', 'OCCUPIED', 'RESERVED', 'MAINTENANCE', 'BLOCKED']).optional(),
});

export const roomFilterSchema = paginationSchema.extend({
  propertyId: z.string().uuid().optional(),
  buildingId: z.string().uuid().optional(),
  floorId: z.string().uuid().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'MAINTENANCE', 'BLOCKED']).optional(),
});

export const occupancyFilterSchema = z.object({
  propertyId: z.string().uuid().optional(),
  buildingId: z.string().uuid().optional(),
  floorId: z.string().uuid().optional(),
});
