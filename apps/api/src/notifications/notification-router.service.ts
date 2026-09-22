import { Injectable, Logger } from '@nestjs/common';
import { NotificationChannel } from '@apnaspace/database';
import { PrismaService } from '../prisma/prisma.service';

export interface RouteNotificationInput {
  tenantId: string;
  requestedChannel?: NotificationChannel;
  recipientPhone?: string | null;
  recipientEmail?: string | null;
}

export interface RouteNotificationDecision {
  primaryChannel: NotificationChannel;
  fallbackChannel?: NotificationChannel;
  enabled: boolean;
  reason?: string;
}

@Injectable()
export class NotificationRouterService {
  private readonly logger = new Logger(NotificationRouterService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Determine primary channel and potential fallback channel based on
   * tenant notification settings and recipient contact availability.
   */
  async route(input: RouteNotificationInput): Promise<RouteNotificationDecision> {
    const { tenantId, requestedChannel, recipientPhone, recipientEmail } = input;

    // Fetch tenant settings
    const settings = await this.prisma.raw.tenantNotificationSettings.findUnique({
      where: { tenantId },
    });

    const whatsappEnabled = settings?.whatsappEnabled ?? true;
    const smsEnabled = settings?.smsEnabled ?? true;
    const emailEnabled = settings?.emailEnabled ?? true;

    // If a specific channel was explicitly requested
    if (requestedChannel) {
      if (requestedChannel === NotificationChannel.WHATSAPP) {
        if (!whatsappEnabled) {
          return {
            primaryChannel: NotificationChannel.WHATSAPP,
            enabled: false,
            reason: 'WhatsApp channel is disabled in tenant notification settings',
          };
        }
        if (!recipientPhone) {
          return {
            primaryChannel: NotificationChannel.WHATSAPP,
            enabled: false,
            reason: 'Recipient phone number is missing for WhatsApp notification',
          };
        }
        return {
          primaryChannel: NotificationChannel.WHATSAPP,
          fallbackChannel: smsEnabled && recipientPhone ? NotificationChannel.SMS : undefined,
          enabled: true,
        };
      }

      if (requestedChannel === NotificationChannel.SMS) {
        if (!smsEnabled) {
          return {
            primaryChannel: NotificationChannel.SMS,
            enabled: false,
            reason: 'SMS channel is disabled in tenant notification settings',
          };
        }
        if (!recipientPhone) {
          return {
            primaryChannel: NotificationChannel.SMS,
            enabled: false,
            reason: 'Recipient phone number is missing for SMS notification',
          };
        }
        return {
          primaryChannel: NotificationChannel.SMS,
          enabled: true,
        };
      }

      if (requestedChannel === NotificationChannel.EMAIL) {
        if (!emailEnabled) {
          return {
            primaryChannel: NotificationChannel.EMAIL,
            enabled: false,
            reason: 'Email channel is disabled in tenant notification settings',
          };
        }
        if (!recipientEmail) {
          return {
            primaryChannel: NotificationChannel.EMAIL,
            enabled: false,
            reason: 'Recipient email is missing for Email notification',
          };
        }
        return {
          primaryChannel: NotificationChannel.EMAIL,
          enabled: true,
        };
      }
    }

    // Default primary channel is WHATSAPP
    if (whatsappEnabled && recipientPhone) {
      return {
        primaryChannel: NotificationChannel.WHATSAPP,
        fallbackChannel: smsEnabled ? NotificationChannel.SMS : undefined,
        enabled: true,
      };
    }

    // Secondary choice: SMS
    if (smsEnabled && recipientPhone) {
      return {
        primaryChannel: NotificationChannel.SMS,
        fallbackChannel: emailEnabled && recipientEmail ? NotificationChannel.EMAIL : undefined,
        enabled: true,
      };
    }

    // Fallback choice: EMAIL
    if (emailEnabled && recipientEmail) {
      return {
        primaryChannel: NotificationChannel.EMAIL,
        enabled: true,
      };
    }

    return {
      primaryChannel: NotificationChannel.WHATSAPP,
      enabled: false,
      reason: 'No suitable enabled channel or recipient contact information found',
    };
  }
}
