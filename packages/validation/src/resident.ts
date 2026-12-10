import { z } from 'zod';

const e164ish = z
  .string()
  .min(10)
  .max(16)
  .regex(/^\+?[0-9]{10,15}$/);

export const inviteResidentSchema = z.object({
  mobile: e164ish,
  fullName: z.string().optional(),
  name: z.string().optional(),
  email: z.string().email().optional(),
  expectedCheckIn: z.coerce.date().optional(),
});

export const residentListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().max(200).optional(),
  mobile: e164ish.optional(),
  name: z.string().max(200).optional(),
  lifecycleStatus: z
    .enum([
      'INVITED',
      'OTP_VERIFIED',
      'PROFILE_PENDING',
      'KYC_PENDING',
      'KYC_VERIFIED',
      'BED_ALLOCATED',
      'AGREEMENT_PENDING',
      'PAYMENT_PENDING',
      'READY_FOR_CHECKIN',
      'CHECKED_IN',
      'ACTIVE',
      'CHECKOUT_REQUESTED',
      'CHECKED_OUT',
      'ARCHIVED',
    ])
    .optional(),
  propertyId: z.string().uuid().optional(),
  roomId: z.string().uuid().optional(),
  bedId: z.string().uuid().optional(),
});

export const updateResidentProfileSchema = z.object({
  fullName: z.string().min(2).max(200).optional(),
  photoKey: z.string().max(500).optional(),
  dateOfBirth: z.coerce.date().optional(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER', 'UNSPECIFIED']).optional(),
  email: z.string().email().max(255).optional().or(z.literal('')),
});

export const createEmergencyContactSchema = z.object({
  name: z.string().min(1).max(200),
  phone: e164ish,
  relationship: z.string().min(1).max(100),
});

export const updateEmergencyContactSchema = createEmergencyContactSchema.partial();

export const allocateBedSchema = z.object({
  bedId: z.string().uuid(),
  expectedCheckIn: z.coerce.date().optional(),
  rentPaise: z.number().int().min(0).optional(),
  depositPaise: z.number().int().min(0).optional(),
});

export const checkInResidentSchema = z.object({
  checkInAt: z.coerce.date().optional(),
  notes: z.string().min(1).max(2000).optional(),
});

export const residentCheckoutRequestSchema = z.object({
  expectedCheckoutDate: z.coerce.date(),
  reason: z.string().min(1).max(500).optional(),
  notes: z.string().min(1).max(2000).optional(),
});

export const approveCheckoutRequestSchema = z.object({
  notes: z.string().min(1).max(2000).optional(),
});

export const rejectCheckoutRequestSchema = z.object({
  rejectReason: z.string().min(1).max(500),
  notes: z.string().min(1).max(2000).optional(),
});

export const completeCheckoutSchema = z.object({
  actualCheckoutAt: z.coerce.date().optional(),
  notes: z.string().min(1).max(2000).optional(),
});

export const checkoutRequestListSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z
    .enum(['REQUESTED', 'APPROVED', 'REJECTED', 'CHANGES_REQUESTED', 'SETTLED', 'COMPLETED'])
    .optional(),
  residentId: z.string().uuid().optional(),
  fromExpectedDate: z.coerce.date().optional(),
  toExpectedDate: z.coerce.date().optional(),
});

export const bedHistorySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const createComplaintSchema = z.object({
  category: z.string().min(1).max(100),
  title: z.string().min(2).max(200),
  description: z.string().min(5).max(2000),
});

export const createComplaintCommentSchema = z.object({
  body: z.string().min(1).max(2000),
});

export const complaintListQuerySchema = z.object({
  status: z
    .enum(['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'ALL'])
    .optional()
    .default('ALL'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const updateComplaintSchema = z.object({
  status: z
    .enum(['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'])
    .optional(),
  assigneeId: z.string().uuid().nullable().optional(),
});

export const submitOfflinePaymentSchema = z.object({
  amountPaise: z.number().int().min(1),
  method: z.enum(['UPI', 'BANK_TRANSFER', 'CASH']).default('UPI'),
  reference: z.string().min(1).max(100),
  notes: z.string().max(1000).optional(),
});

export type InviteResidentInput = z.infer<typeof inviteResidentSchema>;
export type UpdateResidentProfileInput = z.infer<typeof updateResidentProfileSchema>;
export type CreateEmergencyContactInput = z.infer<typeof createEmergencyContactSchema>;
export type UpdateEmergencyContactInput = z.infer<typeof updateEmergencyContactSchema>;
export type AllocateBedInput = z.infer<typeof allocateBedSchema>;
export type CheckInResidentInput = z.infer<typeof checkInResidentSchema>;
export type ResidentCheckoutRequestInput = z.infer<typeof residentCheckoutRequestSchema>;
export type ApproveCheckoutRequestInput = z.infer<typeof approveCheckoutRequestSchema>;
export type RejectCheckoutRequestInput = z.infer<typeof rejectCheckoutRequestSchema>;
export type CompleteCheckoutInput = z.infer<typeof completeCheckoutSchema>;
export type CheckoutRequestListQuery = z.infer<typeof checkoutRequestListSchema>;
export type BedHistoryQuery = z.infer<typeof bedHistorySchema>;
export type CreateComplaintInput = z.infer<typeof createComplaintSchema>;
export type CreateComplaintCommentInput = z.infer<typeof createComplaintCommentSchema>;
export type ComplaintListQuery = z.infer<typeof complaintListQuerySchema>;
export type UpdateComplaintInput = z.infer<typeof updateComplaintSchema>;
export type SubmitOfflinePaymentInput = z.infer<typeof submitOfflinePaymentSchema>;
