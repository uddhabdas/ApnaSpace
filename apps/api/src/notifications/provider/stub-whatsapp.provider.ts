import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { NotificationChannel } from '@apnaspace/database';
import type {
  SendNotificationInput,
  SendNotificationResult,
  WhatsAppProvider,
} from './notification-provider.interface';

@Injectable()
export class StubWhatsAppProvider implements WhatsAppProvider {
  readonly channel = NotificationChannel.WHATSAPP;
  readonly name = 'stub';

  // In-memory log for test verification
  public readonly sentMessages: Array<SendNotificationInput & { providerMessageId: string; sentAt: Date }> = [];
  public failNext = false;

  validateConfig(): boolean {
    return true;
  }

  async send(input: SendNotificationInput): Promise<SendNotificationResult> {
    // Check if test or metadata requested simulated failure
    const simulateFailure =
      this.failNext ||
      input.metadata?.simulateFailure === true ||
      input.recipient.endsWith('0000000000') ||
      process.env.SIMULATE_WHATSAPP_FAILURE === 'true';

    if (simulateFailure) {
      this.failNext = false;
      return {
        success: false,
        error: 'Simulated WhatsApp gateway delivery error',
        retryable: true,
      };
    }

    const providerMessageId = `wamid_stub_${randomUUID()}`;
    this.sentMessages.push({
      ...input,
      providerMessageId,
      sentAt: new Date(),
    });

    return {
      success: true,
      providerMessageId,
    };
  }

  clear(): void {
    this.sentMessages.length = 0;
  }
}
