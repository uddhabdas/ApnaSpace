import { Injectable, Logger } from '@nestjs/common';
import { NotificationChannel } from '@apnaspace/database';
import {
  SendNotificationInput,
  SendNotificationResult,
  SmsProvider,
} from './notification-provider.interface';

@Injectable()
export class Msg91SmsProvider implements SmsProvider {
  readonly channel = NotificationChannel.SMS;
  readonly name = 'msg91';
  private readonly logger = new Logger(Msg91SmsProvider.name);

  private get apiKey(): string {
    return process.env.SMS_API_KEY || '';
  }

  validateConfig(): boolean {
    return Boolean(this.apiKey);
  }

  async send(input: SendNotificationInput): Promise<SendNotificationResult> {
    if (!this.apiKey) {
      return { success: false, error: 'SMS_API_KEY is not configured', retryable: false };
    }

    try {
      const mobile = input.recipient.replace(/\D/g, '');
      const res = await fetch('https://control.msg91.com/api/v5/flow/', {
        method: 'POST',
        headers: {
          authkey: this.apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          template_id: process.env.SMS_TEMPLATE_ID || input.templateKey || '',
          sender: process.env.SMS_SENDER_ID || 'APNASP',
          recipients: [
            {
              mobiles: mobile.startsWith('91') ? mobile : `91${mobile}`,
              message: input.body,
              ...(input.templateVars ?? {}),
            },
          ],
        }),
      });

      if (!res.ok) {
        const text = await res.text();
        this.logger.warn(`MSG91 SMS failed (${res.status}): ${text}`);
        return { success: false, error: `HTTP ${res.status}: ${text}`, retryable: res.status >= 500 };
      }

      const data = (await res.json()) as { request_id?: string };
      return { success: true, providerMessageId: data.request_id };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown SMS error';
      return { success: false, error: message, retryable: true };
    }
  }
}
