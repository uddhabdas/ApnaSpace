import { loadEnv } from '@apnaspace/config';
import { createPaymentProvider } from '../src/payments/create-payment-provider';
import { StubPaymentProvider } from '../src/payments/stub-payment.provider';
import { RazorpayPaymentProvider } from '../src/payments/razorpay-payment.provider';
import { createKycProvider } from '../src/kyc/create-kyc-provider';
import { StubKycProvider } from '../src/kyc/stub-kyc.provider';
import { createWhatsAppProvider } from '../src/notifications/create-notification-providers';
import { StubWhatsAppProvider } from '../src/notifications/provider/stub-whatsapp.provider';

describe('P0 provider factories', () => {
  const envBackup = { ...process.env };

  afterEach(() => {
    process.env = { ...envBackup };
    jest.resetModules();
  });

  it('defaults to stub payment provider', () => {
    process.env.PAYMENT_PROVIDER = 'stub';
    loadEnv(process.env);
    const p = createPaymentProvider();
    expect(p).toBeInstanceOf(StubPaymentProvider);
  });

  it('selects razorpay payment provider', () => {
    process.env.PAYMENT_PROVIDER = 'razorpay';
    loadEnv(process.env);
    const p = createPaymentProvider();
    expect(p).toBeInstanceOf(RazorpayPaymentProvider);
    expect(p.name).toBe('RAZORPAY');
  });

  it('defaults to stub kyc provider', () => {
    process.env.KYC_PROVIDER = 'stub';
    loadEnv(process.env);
    const k = createKycProvider();
    expect(k).toBeInstanceOf(StubKycProvider);
  });

  it('defaults to stub whatsapp provider', () => {
    process.env.WHATSAPP_PROVIDER = 'stub';
    loadEnv(process.env);
    const w = createWhatsAppProvider();
    expect(w).toBeInstanceOf(StubWhatsAppProvider);
  });
});