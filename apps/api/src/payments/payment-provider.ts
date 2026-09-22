export type ProviderPaymentStatus =
  | 'CREATED'
  | 'PENDING'
  | 'SUCCESS'
  | 'FAILED'
  | 'EXPIRED'
  | 'CANCELLED';

export type CreatePaymentInput = {
  tenantId: string;
  paymentId: string;
  amountPaise: number;
  currency?: string;
  residentId?: string;
  residentMobile?: string;
  residentName?: string;
  residentEmail?: string;
  invoiceNumber?: string;
  description?: string;
  metadata?: Record<string, unknown>;
};

export type CreatePaymentResult = {
  providerPaymentId: string;
  providerOrderId?: string;
  status: ProviderPaymentStatus;
  expiresAt?: Date;
  gatewayUrl?: string;
  gatewayPayload?: Record<string, unknown>;
};

export type GetPaymentStatusResult = {
  status: ProviderPaymentStatus;
  amountPaise?: number;
  failureReason?: string;
  providerEventId?: string;
};

export type ParsedWebhookEvent = {
  providerEventId: string;
  eventType:
    | 'PAYMENT_SUCCESS'
    | 'PAYMENT_FAILED'
    | 'PAYMENT_EXPIRED'
    | 'REFUND_SUCCESS'
    | 'REFUND_FAILED';
  providerPaymentId: string;
  providerOrderId?: string;
  amountPaise?: number;
  status: ProviderPaymentStatus;
  failureReason?: string;
  providerRefundId?: string;
  rawPayload: Record<string, unknown>;
  rawPayloadHash: string;
};

export type VerifyWebhookOptions = {
  headers: Record<string, string | string[] | undefined>;
  rawBody: string;
};

export interface PaymentProvider {
  readonly name: string;

  createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult>;

  getPaymentStatus(providerPaymentId: string): Promise<GetPaymentStatusResult>;

  verifyWebhookSignature(options: VerifyWebhookOptions): Promise<boolean>;

  parseWebhookEvent(
    payload: Record<string, unknown>,
  ): ParsedWebhookEvent;

  simulateResult?(
    providerPaymentId: string,
    outcome: 'SUCCESS' | 'FAILED' | 'EXPIRED',
    failureReason?: string,
  ): Promise<void>;
}

export const PAYMENT_PROVIDER = Symbol('PAYMENT_PROVIDER');
