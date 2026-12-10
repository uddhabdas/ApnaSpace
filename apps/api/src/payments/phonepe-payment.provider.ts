import { createHash, randomUUID } from 'node:crypto';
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

export class PhonePePaymentProvider implements PaymentProvider {
  readonly name = 'PHONEPE';

  private host(): string {
    return getEnv().NODE_ENV === 'production'
      ? 'https://api.phonepe.com/apis/hermes'
      : 'https://api-preprod.phonepe.com/apis/pg-sandbox';
  }

  private checksum(base64Payload: string): string {
    const env = getEnv();
    const salt = env.PHONEPE_SALT_KEY || env.PAYMENT_PROVIDER_SECRET;
    const index = env.PHONEPE_SALT_INDEX || '1';
    if (!salt) throw new Error('PHONEPE_SALT_KEY or PAYMENT_PROVIDER_SECRET required');
    return `${createHash('sha256').update(`${base64Payload}/pg/v1/pay${salt}`).digest('hex')}###${index}`;
  }

  async createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult> {
    const env = getEnv();
    const merchantId = env.PHONEPE_MERCHANT_ID || env.PAYMENT_PROVIDER_KEY;
    if (!merchantId) throw new Error('PHONEPE_MERCHANT_ID required');

    const transactionId = `PP${input.paymentId.replace(/-/g, '').slice(0, 30)}`;
    const payload = {
      merchantId,
      merchantTransactionId: transactionId,
      merchantUserId: input.residentId ?? input.paymentId,
      amount: input.amountPaise,
      redirectUrl: `${env.APP_URL ?? env.WEB_ORIGIN.split(',')[0]}/resident/invoices?payment=${input.paymentId}`,
      redirectMode: 'POST',
      callbackUrl: `${env.API_PUBLIC_URL}/webhooks/payments/phonepe`,
      paymentInstrument: { type: 'PAY_PAGE' },
    };
    const base64 = Buffer.from(JSON.stringify(payload)).toString('base64');
    const xVerify = this.checksum(base64);

    const res = await fetch(`${this.host()}/pg/v1/pay`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-VERIFY': xVerify,
        'X-MERCHANT-ID': merchantId,
      },
      body: JSON.stringify({ request: base64 }),
    });
    if (!res.ok) {
      throw new Error(`PhonePe pay failed: ${res.status} ${await res.text()}`);
    }
    const json = (await res.json()) as {
      success?: boolean;
      data?: { instrumentResponse?: { redirectInfo?: { url?: string } } };
    };
    const redirectUrl = json.data?.instrumentResponse?.redirectInfo?.url;
    return {
      providerPaymentId: transactionId,
      providerOrderId: transactionId,
      status: 'PENDING',
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      gatewayUrl: redirectUrl,
      gatewayPayload: {
        provider: 'phonepe',
        merchantTransactionId: transactionId,
        amountPaise: input.amountPaise,
        upiIntent: true,
      },
    };
  }

  async getPaymentStatus(providerPaymentId: string): Promise<GetPaymentStatusResult> {
    const env = getEnv();
    const merchantId = env.PHONEPE_MERCHANT_ID || env.PAYMENT_PROVIDER_KEY;
    const path = `/pg/v1/status/${merchantId}/${providerPaymentId}`;
    const xVerify = this.statusChecksum(path);
    const res = await fetch(`${this.host()}${path}`, {
      headers: { 'Content-Type': 'application/json', 'X-VERIFY': xVerify, 'X-MERCHANT-ID': merchantId! },
    });
    if (!res.ok) {
      return { status: 'EXPIRED', failureReason: await res.text() };
    }
    const json = (await res.json()) as { code?: string; data?: { state?: string; amount?: number } };
    const state = json.data?.state ?? json.code ?? 'PENDING';
    return {
      status: this.mapStatus(String(state)),
      amountPaise: json.data?.amount,
    };
  }

  async verifyWebhookSignature(options: VerifyWebhookOptions): Promise<boolean> {
    const xVerify = options.headers['x-verify'];
    if (!xVerify || Array.isArray(xVerify)) return false;
    const body = JSON.parse(options.rawBody) as { response?: string };
    const base64 = body.response ?? '';
    const expected = this.checksum(base64);
    return xVerify === expected;
  }

  parseWebhookEvent(payload: Record<string, unknown>): ParsedWebhookEvent {
    const decoded =
      typeof payload.response === 'string'
        ? (JSON.parse(Buffer.from(payload.response, 'base64').toString('utf8')) as Record<
            string,
            unknown
          >)
        : payload;
    const data = (decoded.data as Record<string, unknown>) ?? decoded;
    const txnId = String(data.merchantTransactionId ?? data.transactionId ?? '');
    const state = String(data.state ?? data.code ?? 'FAILED');
    const status = this.mapStatus(state);
    const amountPaise = typeof data.amount === 'number' ? data.amount : undefined;
    const raw = JSON.stringify(payload);
    return {
      providerEventId: String(data.transactionId ?? `ppe_${randomUUID()}`),
      eventType: status === 'SUCCESS' ? 'PAYMENT_SUCCESS' : 'PAYMENT_FAILED',
      providerPaymentId: txnId,
      providerOrderId: txnId,
      amountPaise,
      status,
      rawPayload: payload,
      rawPayloadHash: createHash('sha256').update(raw).digest('hex'),
    };
  }

  private statusChecksum(path: string): string {
    const env = getEnv();
    const salt = env.PHONEPE_SALT_KEY || env.PAYMENT_PROVIDER_SECRET;
    const index = env.PHONEPE_SALT_INDEX || '1';
    return `${createHash('sha256').update(`${path}${salt}`).digest('hex')}###${index}`;
  }

  private mapStatus(state: string): ProviderPaymentStatus {
    const s = state.toUpperCase();
    if (['COMPLETED', 'SUCCESS', 'PAYMENT_SUCCESS'].includes(s)) return 'SUCCESS';
    if (['FAILED', 'PAYMENT_ERROR', 'DECLINED'].includes(s)) return 'FAILED';
    if (['EXPIRED'].includes(s)) return 'EXPIRED';
    return 'PENDING';
  }
}