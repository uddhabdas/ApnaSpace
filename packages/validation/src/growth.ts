import { z } from 'zod';

export const publicLeadSchema = z.object({
  name: z.string().min(2).max(120),
  phone: z.string().min(10).max(16),
  email: z.string().email().optional(),
  message: z.string().max(1000).optional(),
  moveInDate: z.coerce.date().optional(),
  bedId: z.string().uuid().optional(),
});

export const scheduleVisitSchema = z.object({
  visitScheduledAt: z.coerce.date(),
  notes: z.string().max(500).optional(),
});

export const reserveTokenSchema = z.object({
  name: z.string().min(2).max(120),
  phone: z.string().min(10).max(16),
  bedId: z.string().uuid().optional(),
});

export const updateLeadStatusSchema = z.object({
  status: z.enum(['INQUIRY', 'VISIT_SCHEDULED', 'TOKEN_PENDING', 'TOKEN_PAID', 'CHECKIN', 'LOST']),
});

export const createCommunityPostSchema = z.object({
  kind: z.enum(['ANNOUNCEMENT', 'POLL', 'NOTICE']).default('ANNOUNCEMENT'),
  title: z.string().min(2).max(200),
  body: z.string().min(1).max(4000),
  pollOptions: z.array(z.string().min(1).max(120)).optional(),
  pollEndsAt: z.coerce.date().optional(),
  pinned: z.boolean().optional(),
});

export const pollVoteSchema = z.object({
  optionKey: z.string().min(1).max(64),
});

export const pushSubscribeSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
});

export const exportRangeSchema = z.object({
  from: z.coerce.date(),
  to: z.coerce.date(),
});

export type PublicLeadInput = z.infer<typeof publicLeadSchema>;
export type ScheduleVisitInput = z.infer<typeof scheduleVisitSchema>;
export type ReserveTokenInput = z.infer<typeof reserveTokenSchema>;
export type CreateCommunityPostInput = z.infer<typeof createCommunityPostSchema>;
export type ExportRangeInput = z.infer<typeof exportRangeSchema>;
export type PushSubscribeInput = z.infer<typeof pushSubscribeSchema>;