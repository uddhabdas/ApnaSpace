import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { Logger } from '@nestjs/common';
import type {
  CreatePaymentInput,
  CreatePaymentResult,
  GetPaymentStatusResult,
  ParsedWebhookEvent,
  PaymentProvider,
  ProviderPaymentStatus,
  VerifyWebhookOptions,
} from './payment-provider';

export class RazorpayPaymentProvider implements PaymentProvider {
  readonly name = 'RAZORPAY';
  private readonly logger = new Logger(RazorpayPaymentProvider.name);
  private readonly keyId: string;
  private readonly keySecret: string;
  private readonly webhookSecret: string;

  constructor(opts?: { keyId?: string; keySecret?: string; webhookSecret?: string }) {
    this.keyId = opts?.keyId ?? process.env.PAYMENT_PROVIDER_KEY ?? '';
    this.keySecret = opts?.keySecret ?? process.env.PAYMENT_PROVIDER_SECRET ?? '';
    this.webhookSecret = opts?.webhookSecret ?? process.env.PAYMENT_WEBHOOK_SECRET ?? '';
  }

  private authHeader(): string {
    return `Basic ${Buffer.from(`${this.keyId}:${this.keySecret}`).toString('base64')}`;
  }

  async createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult> {
    if (!this.keyId || !this.keySecret) {
      throw new Error('Razorpay credentials (PAYMENT_PROVIDER_KEY / PAYMENT_PROVIDER_SECRET) are not configured');
    }

    const res = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: this.authHeader(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: input.amountPaise,
        currency: input.currency ?? 'INR',
        receipt: input.invoiceNumber ?? input.paymentId,
        notes: {
          tenantId: input.tenantId,
          paymentId: input.paymentId,
          ...(input.metadata ?? {}),
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      this.logger.error(`Razorpay order creation failed (${res.status}): ${errText}`);
      throw new Error(`Razorpay order creation failed: ${res.status}`);
    }

    const order = (await res.json()) as { id: string; amount: number; currency: string; status: string };
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

    return {
      providerPaymentId: order.id,
      providerOrderId: order.id,
      status: 'PENDING',
      expiresAt,
      gatewayPayload: {
        provider: 'RAZORPAY',
        keyId: this.keyId,
        orderId: order.id,
        amountPaise: order.amount,
        currency: order.currency,
        name: 'ApnaSpace',
        description: input.description ?? 'PG Rent Payment',
        prefill: {
          name: input.residentName ?? '',
          email: input.residentEmail ?? '',
          contact: input.residentMobile ?? '',
        },
      },
    };
  }

  async getPaymentStatus(providerPaymentId: string): Promise<GetPaymentStatusResult> {
    if (!this.keyId || !this.keySecret) {
      return { status: 'PENDING' };
    }

    const endpoint = providerPaymentId.startsWith('order_')
      ? `https://api.razorpay.com/v1/orders/${providerPaymentId}/payments`
      : `https://api.razorpay.com/v1/payments/${providerPaymentId}`;

    const res = await fetch(endpoint, {
      headers: { Authorization: this.authHeader() },
    });

    if (!res.ok) {
      return { status: 'PENDING' };
    }

    const data = (await res.json()) as Record<string, unknown>;
    const payment = Array.isArray(data.items)
      ? ((data.items as Record<string, unknown>[])[0] ?? {})
      : data;

    const rzpStatus = String(payment.status ?? '').toLowerCase();
    let status: ProviderPaymentStatus = 'PENDING';
    if (rzpStatus === 'captured' || rzpStatus === 'authorized') status = 'SUCCESS';
    else if (rzpStatus === 'failed') status = 'FAILED';

    return {
      status,
      amountPaise: typeof payment.amount === 'number' ? payment.amount : undefined,
      failureReason: typeof payment.error_description === 'string' ? payment.error_description : undefined,
    };
  }

  async verifyWebhookSignature(options: VerifyWebhookOptions): Promise<boolean> {
    if (!this.webhookSecret) {
      this.logger.warn('PAYMENT_WEBHOOK_SECRET is not set; rejecting webhook');
      return false;
    }
    const rawSig = options.headers['x-razorpay-signature'] ?? options.headers['x-webhook-signature'];
    const signature = Array.isArray(rawSig) ? rawSig[0] : rawSig;
    if (!signature) return false;

    const expected = createHmac('sha256', this.webhookSecret).update(options.rawBody).digest('hex');
    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expected);
    return sigBuf.length === expBuf.length && timingSafeEqual(sigBuf, expBuf);
  }

  parseWebhookEvent(payload: Record<string, unknown>): ParsedWebhookEvent {
    const rawPayloadHash = createHash('sha256').update(JSON.stringify(payload)).digest('hex');
    const event = String(payload.event ?? '');
    const entity =
      ((payload.payload as Record<string, unknown> | undefined)?.payment as Record<string, unknown> | undefined)
        ?.entity as Record<string, unknown> | undefined;

    const providerPaymentId = String(entity?.order_id ?? entity?.id ?? '');
    const providerOrderId = typeof entity?.order_id === 'string' ? entity.order_id : undefined;
    const amountPaise = typeof entity?.amount === 'number' ? entity.amount : undefined;

    let eventType: ParsedWebhookEvent['eventType'] = 'PAYMENT_SUCCESS';
    let status: ProviderPaymentStatus = 'SUCCESS';

    if (event === 'payment.failed') {
      eventType = 'PAYMENT_FAILED';
      status = 'FAILED';
    } else if (event === 'refund.processed') {
      eventType = 'REFUND_SUCCESS';
      status = 'SUCCESS';
    } else if (event === 'refund.failed') {
      eventType = 'REFUND_FAILED';
      status = 'FAILED';
    }

    return {
      providerEventId: String(payload.account_id ?? '') + ':' + rawPayloadHash.slice(0, 16),
      eventType,
      providerPaymentId,
      providerOrderId,
      amountPaise,
      status,
      failureReason: typeof entity?.error_description === 'string' ? entity.error_description : undefined,
      rawPayload: payload,
      rawPayloadHash,
    };
  }
}
