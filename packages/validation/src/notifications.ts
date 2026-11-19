import { z } from 'zod';

export const notificationChannelSchema = z.enum([
  'WHATSAPP',
  'SMS',
  'EMAIL',
  'IN_APP',
  'PUSH',
]);

export const notificationStatusSchema = z.enum([
  'PENDING',
  'QUEUED',
  'SENDING',
  'SENT',
  'DELIVERED',
  'FAILED',
  'CANCELLED',
]);

export const notificationListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  residentId: z.string().uuid().optional(),
  type: z.string().optional(),
  channel: notificationChannelSchema.optional(),
  status: notificationStatusSchema.optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  search: z.string().optional(),
});

export const updateNotificationSettingsSchema = z.object({
  whatsappEnabled: z.boolean().optional(),
  smsEnabled: z.boolean().optional(),
  emailEnabled: z.boolean().optional(),
  invoiceReminders: z.boolean().optional(),
  paymentNotifications: z.boolean().optional(),
  checkoutNotifications: z.boolean().optional(),
  welcomeMessages: z.boolean().optional(),
  kycNotifications: z.boolean().optional(),
  rentReminderDays: z.array(z.number()).optional(),
});

export const sendDirectNotificationSchema = z.object({
  recipient: z.string().min(3).max(255).optional(),
  recipientPhone: z.string().optional(),
  recipientEmail: z.string().optional(),
  channel: z.enum(['WHATSAPP', 'SMS', 'EMAIL']).optional(),
  type: z.string().min(1).max(100).optional().default('DIRECT_MESSAGE'),
  body: z.string().min(1).max(4000),
  subject: z.string().max(255).optional(),
  residentId: z.string().uuid().optional(),
});

export type NotificationChannelType = z.infer<typeof notificationChannelSchema>;
export type NotificationStatusType = z.infer<typeof notificationStatusSchema>;
export type NotificationListQuery = z.infer<typeof notificationListQuerySchema>;
export type UpdateNotificationSettingsInput = z.infer<typeof updateNotificationSettingsSchema>;
export type SendDirectNotificationInput = z.infer<typeof sendDirectNotificationSchema>;
