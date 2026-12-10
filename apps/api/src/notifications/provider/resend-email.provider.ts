import { Injectable, Logger } from '@nestjs/common';
import { getEnv } from '@apnaspace/config';
import { NotificationChannel } from '@apnaspace/database';
import {
  EmailProvider,
  SendNotificationInput,
  SendNotificationResult,
} from './notification-provider.interface';

@Injectable()
export class ResendEmailProvider implements EmailProvider {
  readonly channel = NotificationChannel.EMAIL;
  readonly name = 'resend';
  private readonly logger = new Logger(ResendEmailProvider.name);

  validateConfig(): boolean {
    return Boolean(getEnv().RESEND_API_KEY?.trim());
  }

  async send(input: SendNotificationInput): Promise<SendNotificationResult> {
    const env = getEnv();
    if (!this.validateConfig()) {
      return { success: false, error: 'RESEND_API_KEY missing', retryable: false };
    }

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: [input.recipient],
        subject: input.subject ?? 'ApnaSpace notification',
        text: input.body,
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      this.logger.error(`Resend failed: ${res.status} ${text}`);
      return { success: false, error: text, retryable: res.status >= 500 };
    }

    const json = (await res.json()) as { id?: string };
    return { success: true, providerMessageId: json.id };
  }
}