import { Injectable, Logger } from '@nestjs/common';
import { NotificationChannel } from '@apnaspace/database';
import {
  EmailProvider,
  SendNotificationInput,
  SendNotificationResult,
} from './notification-provider.interface';

@Injectable()
export class StubEmailProvider implements EmailProvider {
  readonly channel = NotificationChannel.EMAIL;
  readonly name = 'stub';

  validateConfig(): boolean {
    return true;
  }

  private readonly logger = new Logger(StubEmailProvider.name);
  public sentMessages: Array<SendNotificationInput & { sentAt: Date; messageId: string }> = [];
  public failNext = false;

  async send(input: SendNotificationInput): Promise<SendNotificationResult> {
    this.logger.log(`[StubEmail] Sending Email to ${input.recipient} (Subject: ${input.subject || 'No Subject'})`);

    if (this.failNext) {
      this.failNext = false;
      this.logger.warn(`[StubEmail] Simulated failure for recipient ${input.recipient}`);
      return {
        success: false,
        error: 'Simulated Email provider failure',
        retryable: true,
      };
    }

    const messageId = `email_stub_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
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
        channel: 'EMAIL',
        subject: input.subject || 'Notification from ApnaSpace',
        recipient: input.recipient,
        timestamp: sentRecord.sentAt.toISOString(),
      },
    };
  }

  clear(): void {
    this.sentMessages = [];
    this.failNext = false;
  }
}
