import { Injectable, Logger } from '@nestjs/common';
import { getEnv } from '@apnaspace/config';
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

  validateConfig(): boolean {
    const env = getEnv();
    return Boolean(env.SMS_API_KEY?.trim());
  }

  async send(input: SendNotificationInput): Promise<SendNotificationResult> {
    const env = getEnv();
    if (!this.validateConfig()) {
      return { success: false, error: 'MSG91 auth key missing', retryable: false };
    }

    const mobile = input.recipient.replace(/^\+91/, '').replace(/^\+/, '');
    const templateId = env.SMS_DLT_TEMPLATE_ID;
    const url = new URL('https://control.msg91.com/api/v5/flow/');
    const body = templateId
      ? {
          template_id: templateId,
          short_url: '0',
          recipients: [{ mobiles: mobile, VAR1: input.body.slice(0, 160) }],
        }
      : {
          sender: env.SMS_SENDER_ID,
          route: '4',
          country: '91',
          sms: [{ message: input.body, to: [mobile] }],
        };

    const res = await fetch(url.toString(), {
      method: 'POST',
      headers: {
        authkey: env.SMS_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const text = await res.text();
      this.logger.error(`MSG91 failed: ${res.status} ${text}`);
      return { success: false, error: text, retryable: res.status >= 500 };
    }

    const json = (await res.json()) as { type?: string; message?: string; request_id?: string };
    return {
      success: true,
      providerMessageId: json.request_id ?? `msg91_${Date.now()}`,
      metadata: { response: json },
    };
  }
}