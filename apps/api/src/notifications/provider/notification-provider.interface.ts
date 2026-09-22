import { NotificationChannel } from '@apnaspace/database';

export interface SendNotificationInput {
  recipient: string; // phone number (e.g. +91...) or email address
  notificationId?: string;
  type?: string;
  templateKey?: string;
  templateVars?: Record<string, string | number | boolean | null | undefined>;
  body: string;
  subject?: string;
  metadata?: Record<string, unknown>;
}

export interface SendNotificationResult {
  success: boolean;
  providerMessageId?: string;
  error?: string;
  retryable?: boolean;
}

export interface NotificationProvider {
  readonly channel: NotificationChannel;
  readonly name: string;
  send(input: SendNotificationInput): Promise<SendNotificationResult>;
  validateConfig(): boolean;
}

export interface WhatsAppProvider extends NotificationProvider {
  readonly channel: NotificationChannel.WHATSAPP;
}

export interface SmsProvider extends NotificationProvider {
  readonly channel: NotificationChannel.SMS;
}

export interface EmailProvider extends NotificationProvider {
  readonly channel: NotificationChannel.EMAIL;
}

export const WHATSAPP_PROVIDER = Symbol('WHATSAPP_PROVIDER');
export const SMS_PROVIDER = Symbol('SMS_PROVIDER');
export const EMAIL_PROVIDER = Symbol('EMAIL_PROVIDER');
