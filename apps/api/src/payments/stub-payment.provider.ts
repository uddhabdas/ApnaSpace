import { randomUUID, createHash } from 'node:crypto';
import type {
  CreatePaymentInput,
  CreatePaymentResult,
  GetPaymentStatusResult,
  ParsedWebhookEvent,
  PaymentProvider,
  ProviderPaymentStatus,
  VerifyWebhookOptions,
} from './payment-provider';

type StubPaymentSession = {
  status: ProviderPaymentStatus;
  amountPaise: number;
  orderId?: string;
  failureReason?: string;
  eventId?: string;
};

export class StubPaymentProvider implements PaymentProvider {
  readonly name = 'STUB';

  private readonly sessions = new Map<string, StubPaymentSession>();

  async createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult> {
    const providerPaymentId = `stub_pay_${randomUUID()}`;
    const providerOrderId = `stub_ord_${randomUUID()}`;
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

    this.sessions.set(providerPaymentId, {
      status: 'PENDING',
      amountPaise: input.amountPaise,
      orderId: providerOrderId,
    });

    return {
      providerPaymentId,
      providerOrderId,
      status: 'PENDING',
      expiresAt,
      gatewayUrl: `https://stub.example.com/pay/${providerPaymentId}`,
      gatewayPayload: {
        provider: 'stub',
        sessionId: providerPaymentId,
        amountPaise: input.amountPaise,
      },
    };
  }

  async getPaymentStatus(providerPaymentId: string): Promise<GetPaymentStatusResult> {
    const session = this.sessions.get(providerPaymentId);
    if (!session) {
      return { status: 'EXPIRED', failureReason: 'Unknown provider payment' };
    }
    return {
      status: session.status,
      amountPaise: session.amountPaise,
      failureReason: session.failureReason,
      providerEventId: session.eventId,
    };
  }

  async verifyWebhookSignature(options: VerifyWebhookOptions): Promise<boolean> {
    const signature =
      options.headers['x-webhook-signature'] ||
      options.headers['x-stub-signature'];
    if (signature === 'invalid-signature') {
      return false;
    }
    return true;
  }

  parseWebhookEvent(payload: Record<string, unknown>): ParsedWebhookEvent {
    const eventType = payload.eventType as ParsedWebhookEvent['eventType'];
    const providerPaymentId = String(payload.providerPaymentId ?? '');
    const providerOrderId = payload.providerOrderId
      ? String(payload.providerOrderId)
      : undefined;
    const providerEventId = String(
      payload.providerEventId ?? `stub_evt_${randomUUID()}`,
    );
    const amountPaise =
      typeof payload.amountPaise === 'number' ? payload.amountPaise : undefined;
    const status = (payload.status as ProviderPaymentStatus) ?? 'PENDING';
    const failureReason = payload.failureReason
      ? String(payload.failureReason)
      : undefined;
    const providerRefundId = payload.providerRefundId
      ? String(payload.providerRefundId)
      : undefined;

    const raw = JSON.stringify(payload);
    const rawPayloadHash = createHash('sha256').update(raw).digest('hex');

    return {
      providerEventId,
      eventType,
      providerPaymentId,
      providerOrderId,
      amountPaise,
      status,
      failureReason,
      providerRefundId,
      rawPayload: payload,
      rawPayloadHash,
    };
  }

  async simulateResult(
    providerPaymentId: string,
    outcome: 'SUCCESS' | 'FAILED' | 'EXPIRED',
    failureReason?: string,
  ): Promise<void> {
    const session = this.sessions.get(providerPaymentId);
    if (!session) {
      throw new Error('Unknown provider payment for simulation');
    }
    const eventId = `stub_evt_${randomUUID()}`;
    this.sessions.set(providerPaymentId, {
      ...session,
      status: outcome,
      failureReason:
        outcome === 'FAILED'
          ? failureReason ?? 'Stub payment failed'
          : undefined,
      eventId,
    });
  }
}
