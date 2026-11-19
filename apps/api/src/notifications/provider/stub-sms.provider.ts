import { Injectable, Logger } from '@nestjs/common';
import { NotificationChannel } from '@apnaspace/database';
import {
  SmsProvider,
  SendNotificationInput,
  SendNotificationResult,
} from './notification-provider.interface';

@Injectable()
export class StubSmsProvider implements SmsProvider {
  readonly channel = NotificationChannel.SMS;
  readonly name = 'stub';

  validateConfig(): boolean {
    return true;
  }

  private readonly logger = new Logger(StubSmsProvider.name);
  public sentMessages: Array<SendNotificationInput & { sentAt: Date; messageId: string }> = [];
  public failNext = false;

  async send(input: SendNotificationInput): Promise<SendNotificationResult> {
    this.logger.log(`[StubSms] Sending SMS to ${input.recipient}`);

    if (this.failNext) {
      this.failNext = false;
      this.logger.warn(`[StubSms] Simulated failure for recipient ${input.recipient}`);
      return {
        success: false,
        error: 'Simulated SMS provider outage',
        retryable: true,
      };
    }

    const messageId = `sms_stub_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const sentRecord = {
      ...input,
      sentAt: new Date(),
      messageId,
    };
    this.sentMessages.push(sentRecord);

    return {
      success: true,
      providerMessageId: messageId,
      metadata: {
        channel: 'SMS',
        charCount: input.body.length,
        parts: Math.ceil(input.body.length / 160) || 1,
        timestamp: sentRecord.sentAt.toISOString(),
      },
    };
  }

  clear(): void {
    this.sentMessages = [];
    this.failNext = false;
  }
}
