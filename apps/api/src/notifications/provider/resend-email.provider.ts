import { Injectable, Logger } from '@nestjs/common';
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

  private get apiKey(): string {
    return process.env.RESEND_API_KEY || process.env.SMTP_URL || '';
  }

  private get fromAddress(): string {
    return process.env.EMAIL_FROM || 'ApnaSpace <noreply@apnaspace.com>';
  }

  validateConfig(): boolean {
    return Boolean(this.apiKey);
  }

  async send(input: SendNotificationInput): Promise<SendNotificationResult> {
    if (!this.apiKey) {
      return { success: false, error: 'RESEND_API_KEY is not configured', retryable: false };
    }

    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: this.fromAddress,
          to: [input.recipient],
          subject: input.subject || 'ApnaSpace Notification',
          text: input.body,
        }),
      });

      if (!res.ok) {
        const text = await res.text();
        this.logger.warn(`Resend email failed (${res.status}): ${text}`);
        return { success: false, error: `HTTP ${res.status}: ${text}`, retryable: res.status >= 500 };
      }

      const data = (await res.json()) as { id?: string };
      return { success: true, providerMessageId: data.id };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown email error';
      return { success: false, error: message, retryable: true };
    }
  }
}
