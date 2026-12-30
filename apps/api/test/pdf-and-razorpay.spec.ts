import { createHmac } from 'node:crypto';
import { buildReceiptPdfBuffer } from '../src/payments/pdf-receipt';
import { RazorpayPaymentProvider } from '../src/payments/razorpay-payment.provider';

describe('buildReceiptPdfBuffer', () => {
  it('generates a valid PDF 1.4 buffer containing receipt details', () => {
    const buf = buildReceiptPdfBuffer({
      receiptNumber: 'RCPT-202612-00001',
      paymentDate: '16/12/2026',
      residentName: 'Rahul Sharma',
      propertyName: 'Demo PG Alpha',
      invoiceNumber: 'INV-202612-0001',
      method: 'UPI',
      amountInr: '8500.00',
      status: 'ISSUED',
    });

    const text = buf.toString('utf8');
    expect(text.startsWith('%PDF-1.4')).toBe(true);
    expect(text).toContain('RCPT-202612-00001');
    expect(text).toContain('Rahul Sharma');
    expect(text).toContain('INR 8500.00');
    expect(text.trim().endsWith('%%EOF')).toBe(true);
  });
});

describe('RazorpayPaymentProvider', () => {
  it('verifies valid x-razorpay-signature HMAC-SHA256 webhook signatures', async () => {
    const secret = 'test_webhook_secret_123';
    const provider = new RazorpayPaymentProvider({
      keyId: 'rzp_test_123',
      keySecret: 'secret_123',
      webhookSecret: secret,
    });

    const rawBody = JSON.stringify({ event: 'payment.captured', payload: { payment: { entity: { id: 'pay_1', order_id: 'order_1', amount: 850000 } } } });
    const sig = createHmac('sha256', secret).update(rawBody).digest('hex');

    await expect(
      provider.verifyWebhookSignature({
        headers: { 'x-razorpay-signature': sig },
        rawBody,
      }),
    ).resolves.toBe(true);

    await expect(
      provider.verifyWebhookSignature({
        headers: { 'x-razorpay-signature': 'bad_sig' },
        rawBody,
      }),
    ).resolves.toBe(false);
  });
});
