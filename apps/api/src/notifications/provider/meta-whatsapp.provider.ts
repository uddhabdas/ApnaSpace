import { Injectable, Logger } from '@nestjs/common';
import { NotificationChannel } from '@apnaspace/database';
import {
  SendNotificationInput,
  SendNotificationResult,
  WhatsAppProvider,
} from './notification-provider.interface';

@Injectable()
export class MetaWhatsAppProvider implements WhatsAppProvider {
  readonly channel = NotificationChannel.WHATSAPP;
  readonly name = 'meta-whatsapp';
  private readonly logger = new Logger(MetaWhatsAppProvider.name);

  private get apiKey(): string {
    return process.env.WHATSAPP_API_KEY || '';
  }

  private get phoneNumberId(): string {
    return process.env.WHATSAPP_PHONE_NUMBER_ID || '';
  }

  validateConfig(): boolean {
    return Boolean(this.apiKey && this.phoneNumberId);
  }

  async send(input: SendNotificationInput): Promise<SendNotificationResult> {
    if (!this.validateConfig()) {
      return {
        success: false,
        error: 'WHATSAPP_API_KEY or WHATSAPP_PHONE_NUMBER_ID is not configured',
        retryable: false,
      };
    }

    try {
      const to = input.recipient.replace(/\D/g, '');
      const res = await fetch(`https://graph.facebook.com/v19.0/${this.phoneNumberId}/messages`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to,
          type: 'text',
          text: { body: input.body },
        }),
      });

      if (!res.ok) {
        const text = await res.text();
        this.logger.warn(`WhatsApp Cloud API failed (${res.status}): ${text}`);
        return { success: false, error: `HTTP ${res.status}: ${text}`, retryable: res.status >= 500 };
      }

      const data = (await res.json()) as { messages?: Array<{ id?: string }> };
      return { success: true, providerMessageId: data.messages?.[0]?.id };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown WhatsApp error';
      return { success: false, error: message, retryable: true };
    }
  }
}
