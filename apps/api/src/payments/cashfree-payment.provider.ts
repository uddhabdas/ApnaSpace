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

export class CashfreePaymentProvider implements PaymentProvider {
  readonly name = 'CASHFREE';

  private baseUrl(): string {
    return getEnv().NODE_ENV === 'production'
      ? 'https://api.cashfree.com/pg'
      : 'https://sandbox.cashfree.com/pg';
  }

  private headers(): Record<string, string> {
    const env = getEnv();
    const appId = env.PAYMENT_PROVIDER_KEY;
    const secret = env.PAYMENT_PROVIDER_SECRET;
    if (!appId || !secret) {
      throw new Error('Cashfree app id and secret (PAYMENT_PROVIDER_*) are required');
    }
    return {
      'x-client-id': appId,
      'x-client-secret': secret,
      'x-api-version': '2023-08-01',
      'Content-Type': 'application/json',
    };
  }

  async createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult> {
    const orderId = `cf_${input.paymentId.replace(/-/g, '').slice(0, 30)}`;
    const body = {
      order_id: orderId,
      order_amount: input.amountPaise / 100,
      order_currency: input.currency ?? 'INR',
      customer_details: {
        customer_id: input.residentId ?? input.paymentId,
        customer_phone: input.residentMobile?.replace(/^\+/, '') ?? '9999999999',
        customer_email: input.residentEmail ?? undefined,
        customer_name: input.residentName ?? 'Resident',
      },
      order_meta: {
        return_url: `${getEnv().APP_URL ?? getEnv().WEB_ORIGIN.split(',')[0]}/resident/invoices?payment=${input.paymentId}`,
        notify_url: `${getEnv().API_PUBLIC_URL}/webhooks/payments/cashfree`,
      },
      order_note: input.description ?? input.invoiceNumber,
    };

    const data = await this.post<{ order_id: string; payment_session_id: string }>(
      '/orders',
      body,
    );
    return {
      providerPaymentId: data.order_id,
      providerOrderId: data.order_id,
      status: 'PENDING',
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
      gatewayPayload: {
        provider: 'cashfree',
        orderId: data.order_id,
        paymentSessionId: data.payment_session_id,
        amountPaise: input.amountPaise,
      },
    };
  }

  async getPaymentStatus(providerPaymentId: string): Promise<GetPaymentStatusResult> {
    const data = await this.get<{ order_status: string; order_amount: number }>(
      `/orders/${providerPaymentId}`,
    );
    return {
      status: this.mapStatus(data.order_status),
      amountPaise: Math.round(Number(data.order_amount) * 100),
    };
  }

  async verifyWebhookSignature(options: VerifyWebhookOptions): Promise<boolean> {
    const secret = getEnv().PAYMENT_WEBHOOK_SECRET || getEnv().PAYMENT_PROVIDER_SECRET;
    if (!secret) return false;
    const ts = options.headers['x-webhook-timestamp'];
    const sig = options.headers['x-webhook-signature'];
    if (!ts || !sig || Array.isArray(ts) || Array.isArray(sig)) return false;
    const payload = `${ts}${options.rawBody}`;
    const expected = createHmac('sha256', secret).update(payload).digest('base64');
    return sig === expected;
  }

  parseWebhookEvent(payload: Record<string, unknown>): ParsedWebhookEvent {
    const data = (payload.data as Record<string, unknown>) ?? payload;
    const order = (data.order as Record<string, unknown>) ?? data;
    const providerOrderId = String(order.order_id ?? data.order_id ?? '');
    const paymentStatus = String(
      order.order_status ?? data.payment_status ?? data.txStatus ?? 'PENDING',
    );
    const status = this.mapStatus(paymentStatus);
    const amountRupees = Number(order.order_amount ?? data.order_amount ?? 0);
    const raw = JSON.stringify(payload);
    return {
      providerEventId: String(payload.event_id ?? `cf_${randomUUID()}`),
      eventType: status === 'SUCCESS' ? 'PAYMENT_SUCCESS' : 'PAYMENT_FAILED',
      providerPaymentId: providerOrderId,
      providerOrderId,
      amountPaise: amountRupees ? Math.round(amountRupees * 100) : undefined,
      status,
      rawPayload: payload,
      rawPayloadHash: createHash('sha256').update(raw).digest('hex'),
    };
  }

  private mapStatus(status: string): ProviderPaymentStatus {
    const s = status.toUpperCase();
    if (['PAID', 'SUCCESS', 'COMPLETED'].includes(s)) return 'SUCCESS';
    if (['FAILED', 'CANCELLED', 'USER_DROPPED'].includes(s)) return 'FAILED';
    if (['EXPIRED'].includes(s)) return 'EXPIRED';
    return 'PENDING';
  }

  private async post<T>(path: string, body: Record<string, unknown>): Promise<T> {
    const res = await fetch(`${this.baseUrl()}${path}`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Cashfree ${path}: ${res.status} ${await res.text()}`);
    return res.json() as Promise<T>;
  }

  private async get<T>(path: string): Promise<T> {
    const res = await fetch(`${this.baseUrl()}${path}`, { headers: this.headers() });
    if (!res.ok) throw new Error(`Cashfree ${path}: ${res.status} ${await res.text()}`);
    return res.json() as Promise<T>;
  }
}