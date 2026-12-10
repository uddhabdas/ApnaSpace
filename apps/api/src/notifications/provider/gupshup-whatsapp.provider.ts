import { Injectable, Logger } from '@nestjs/common';
import { getEnv } from '@apnaspace/config';
import { NotificationChannel } from '@apnaspace/database';
import {
  SendNotificationInput,
  SendNotificationResult,
  WhatsAppProvider,
} from './notification-provider.interface';

@Injectable()
export class GupshupWhatsAppProvider implements WhatsAppProvider {
  readonly channel = NotificationChannel.WHATSAPP;
  readonly name = 'gupshup';
  private readonly logger = new Logger(GupshupWhatsAppProvider.name);

  validateConfig(): boolean {
    const env = getEnv();
    return Boolean(env.WHATSAPP_API_KEY?.trim() && env.WHATSAPP_SOURCE_NUMBER?.trim());
  }

  async send(input: SendNotificationInput): Promise<SendNotificationResult> {
    const env = getEnv();
    if (!this.validateConfig()) {
      return {
        success: false,
        error: 'WHATSAPP_API_KEY and WHATSAPP_SOURCE_NUMBER required',
        retryable: false,
      };
    }

    const phone = input.recipient.replace(/^\+/, '');
    const params = new URLSearchParams({
      channel: 'whatsapp',
      source: env.WHATSAPP_SOURCE_NUMBER,
      destination: phone,
      message: JSON.stringify({
        type: 'text',
        text: input.body,
      }),
      'src.name': env.WHATSAPP_APP_NAME,
    });

    const res = await fetch(`https://api.gupshup.io/wa/api/v1/msg`, {
      method: 'POST',
      headers: {
        apikey: env.WHATSAPP_API_KEY,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });

    if (!res.ok) {
      const text = await res.text();
      this.logger.error(`Gupshup WhatsApp failed: ${res.status} ${text}`);
      return { success: false, error: text, retryable: res.status >= 500 };
    }

    const json = (await res.json()) as { messageId?: string; status?: string };
    return {
      success: json.status !== 'error',
      providerMessageId: json.messageId,
      metadata: json as Record<string, unknown>,
    };
  }
}