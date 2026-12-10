import { getEnv } from '@apnaspace/config';
import type { PaymentProvider } from './payment-provider';
import { CashfreePaymentProvider } from './cashfree-payment.provider';
import { PhonePePaymentProvider } from './phonepe-payment.provider';
import { RazorpayPaymentProvider } from './razorpay-payment.provider';
import { StubPaymentProvider } from './stub-payment.provider';

export function createPaymentProvider(): PaymentProvider {
  const name = (getEnv().PAYMENT_PROVIDER ?? 'stub').toLowerCase();
  switch (name) {
    case 'razorpay':
      return new RazorpayPaymentProvider();
    case 'cashfree':
      return new CashfreePaymentProvider();
    case 'phonepe':
      return new PhonePePaymentProvider();
    default:
      return new StubPaymentProvider();
  }
}