import { createHash, createHmac, randomUUID } from 'node:crypto';
import { getEnv } from '@apnaspace/config';
import type {
  CreatePaymentInput,
  CreatePaymentResult,
  GetPaymentStatusResult,
  ParsedWebhookEvent,
  PaymentProvider,
  ProviderPaymentStatus,
  VerifyWebhookOptions,
} from './payment-provider';

type RazorpayOrder = { id: string; amount: number; currency: string; status: string };
type RazorpayPayment = {
  id: string;
  status: string;
  amount: number;
  order_id?: string;
  error_description?: string;
};

export class RazorpayPaymentProvider implements PaymentProvider {
  readonly name = 'RAZORPAY';

  private authHeader(): string {
    const env = getEnv();
    const key = env.PAYMENT_PROVIDER_KEY;
    const secret = env.PAYMENT_PROVIDER_SECRET;
    if (!key || !secret) {
      throw new Error('RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET (PAYMENT_PROVIDER_*) are required');
    }
    return `Basic ${Buffer.from(`${key}:${secret}`).toString('base64')}`;
  }

  async createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult> {
    const env = getEnv();
    const notes: Record<string, string> = {
      tenantId: input.tenantId,
      paymentId: input.paymentId,
      ...(input.invoiceNumber ? { invoiceNumber: input.invoiceNumber } : {}),
    };

    const orderBody: Record<string, unknown> = {
      amount: input.amountPaise,
      currency: input.currency ?? 'INR',
      receipt: input.paymentId.slice(0, 40),
      notes,
      payment_capture: 1,
    };

    if (env.RAZORPAY_ROUTE_ACCOUNT_ID?.trim()) {
      orderBody.transfers = [
        {
          account: env.RAZORPAY_ROUTE_ACCOUNT_ID.trim(),
          amount: input.amountPaise,
          currency: 'INR',
          notes,
        },
      ];
    }

    const order = await this.apiPost<RazorpayOrder>('/v1/orders', orderBody);
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

    return {
      providerPaymentId: order.id,
      providerOrderId: order.id,
      status: 'PENDING',
      expiresAt,
      gatewayPayload: {
        provider: 'razorpay',
        keyId: env.PAYMENT_PROVIDER_KEY,
        orderId: order.id,
        amountPaise: input.amountPaise,
        currency: input.currency ?? 'INR',
        prefill: {
          name: input.residentName,
          email: input.residentEmail,
          contact: input.residentMobile,
        },
        method: { upi: true, card: true, netbanking: true, wallet: true },
      },
    };
  }

  async getPaymentStatus(providerPaymentId: string): Promise<GetPaymentStatusResult> {
    try {
      const order = await this.apiGet<RazorpayOrder>(`/v1/orders/${providerPaymentId}`);
      if (order.status === 'paid') {
        return { status: 'SUCCESS', amountPaise: order.amount };
      }
      const payments = await this.apiGet<{ items: RazorpayPayment[] }>(
        `/v1/orders/${providerPaymentId}/payments`,
      );
      const latest = payments.items?.[0];
      if (!latest) {
        return { status: 'PENDING', amountPaise: order.amount };
      }
      return {
        status: this.mapStatus(latest.status),
        amountPaise: latest.amount,
        failureReason: latest.error_description,
        providerEventId: latest.id,
      };
    } catch {
      return { status: 'EXPIRED', failureReason: 'Order not found at Razorpay' };
    }
  }

  async verifyWebhookSignature(options: VerifyWebhookOptions): Promise<boolean> {
    const secret = getEnv().PAYMENT_WEBHOOK_SECRET || getEnv().PAYMENT_PROVIDER_SECRET;
    if (!secret) return false;
    const signature = options.headers['x-razorpay-signature'];
    if (!signature || Array.isArray(signature)) return false;
    const expected = createHmac('sha256', secret).update(options.rawBody).digest('hex');
    return signature === expected;
  }

  parseWebhookEvent(payload: Record<string, unknown>): ParsedWebhookEvent {
    const event = String(payload.event ?? '');
    const entity = (payload.payload as { payment?: { entity?: RazorpayPayment } })?.payment
      ?.entity;
    const payment = entity ?? (payload as unknown as RazorpayPayment);
    const providerPaymentId = String(
      payment.order_id ?? payment.id ?? payload.order_id ?? '',
    );
    const providerOrderId = payment.order_id ? String(payment.order_id) : providerPaymentId;
    const amountPaise = typeof payment.amount === 'number' ? payment.amount : undefined;
    const status = this.mapStatus(String(payment.status ?? 'created'));
    const eventType = this.mapEventType(event, status);
    const raw = JSON.stringify(payload);
    return {
      providerEventId: String(payload.id ?? payment.id ?? `rzp_${randomUUID()}`),
      eventType,
      providerPaymentId,
      providerOrderId,
      amountPaise,
      status,
      failureReason: payment.error_description,
      rawPayload: payload,
      rawPayloadHash: createHash('sha256').update(raw).digest('hex'),
    };
  }

  private mapEventType(
    event: string,
    status: ProviderPaymentStatus,
  ): ParsedWebhookEvent['eventType'] {
    if (event.includes('refund')) {
      return event.includes('failed') ? 'REFUND_FAILED' : 'REFUND_SUCCESS';
    }
    if (status === 'SUCCESS') return 'PAYMENT_SUCCESS';
    if (status === 'FAILED') return 'PAYMENT_FAILED';
    if (status === 'EXPIRED') return 'PAYMENT_EXPIRED';
    return 'PAYMENT_FAILED';
  }

  private mapStatus(status: string): ProviderPaymentStatus {
    const s = status.toLowerCase();
    if (['captured', 'paid', 'success', 'authorized'].includes(s)) return 'SUCCESS';
    if (['failed'].includes(s)) return 'FAILED';
    if (['expired'].includes(s)) return 'EXPIRED';
    if (['cancelled'].includes(s)) return 'CANCELLED';
    return 'PENDING';
  }

  private async apiPost<T>(path: string, body: Record<string, unknown>): Promise<T> {
    const res = await fetch(`https://api.razorpay.com${path}`, {
      method: 'POST',
      headers: {
        Authorization: this.authHeader(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Razorpay API ${path} failed: ${res.status} ${text}`);
    }
    return res.json() as Promise<T>;
  }

  private async apiGet<T>(path: string): Promise<T> {
    const res = await fetch(`https://api.razorpay.com${path}`, {
      headers: { Authorization: this.authHeader() },
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Razorpay API ${path} failed: ${res.status} ${text}`);
    }
    return res.json() as Promise<T>;
  }
}