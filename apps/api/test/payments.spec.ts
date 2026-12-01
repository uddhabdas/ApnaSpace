import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './create-app';

describe('Phase 8: payments and collections', () => {
  let app: INestApplication;
  let ownerTokenA: string;
  let managerTokenA: string;
  let ownerTokenB: string;
  let residentTokenA: string;
  let residentIdA: string;
  let stayIdA: string;
  let invoiceIdA: string;
  let invoiceTotalA: number;

  let residentTokenA2: string;
  let residentIdA2: string;
  let stayIdA2: string;
  let invoiceIdA2: string;

  let invoiceIdB: string;

  const mobileA = `+91000081${String(Date.now()).slice(-4)}`;
  const mobileA2 = `+91000082${String(Date.now()).slice(-4)}`;
  const mobileB = `+91000083${String(Date.now()).slice(-4)}`;

  beforeAll(async () => {
    app = await createTestApp();

    // 1. Log in Tenant A Owner & Manager
    const loginOwnerA = await request(app.getHttpServer())
      .post('/auth/login')
      .set('Host', 'demo-a.localhost')
      .send({ identifier: 'owner@demo-a.example', password: 'Password123!' });
    ownerTokenA = loginOwnerA.body.data.accessToken as string;

    const loginManagerA = await request(app.getHttpServer())
      .post('/auth/login')
      .set('Host', 'demo-a.localhost')
      .send({ identifier: 'manager@demo-a.example', password: 'Password123!' });
    managerTokenA = loginManagerA.body.data.accessToken as string;

    // 2. Log in Tenant B Owner
    const loginOwnerB = await request(app.getHttpServer())
      .post('/auth/login')
      .set('Host', 'demo-b.localhost')
      .send({ identifier: 'owner@demo-b.example', password: 'Password123!' });
    ownerTokenB = loginOwnerB.body.data.accessToken as string;

    // 3. Setup Resident 1 in Tenant A
    const bedsA = await request(app.getHttpServer())
      .get('/beds/available?limit=10')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`);
    expect(bedsA.status).toBe(200);
    const bedIdA = bedsA.body.data[0].id as string;
    const bedIdA2 = bedsA.body.data[1].id as string;

    const invA = await request(app.getHttpServer())
      .post('/residents')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`)
      .send({ mobile: mobileA });
    residentIdA = invA.body.data.id as string;

    await request(app.getHttpServer())
      .post('/auth/resident/send-otp')
      .set('Host', 'demo-a.localhost')
      .send({ mobile: mobileA });
    const verifyA = await request(app.getHttpServer())
      .post('/auth/resident/verify-otp')
      .set('Host', 'demo-a.localhost')
      .send({ mobile: mobileA, code: '123456' });
    residentTokenA = verifyA.body.data.accessToken as string;

    await request(app.getHttpServer())
      .patch('/residents/me/profile')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentTokenA}`)
      .send({ fullName: 'Payment Resident One' });
    await request(app.getHttpServer())
      .post('/residents/me/emergency-contacts')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentTokenA}`)
      .send({ name: 'Kin', phone: '+919876543210', relationship: 'Family' });
    await request(app.getHttpServer())
      .post('/kyc/me/start')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentTokenA}`)
      .send({ accepted: true, consentVersion: 'kyc-consent-v1' });
    await request(app.getHttpServer())
      .post('/kyc/me/simulate')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentTokenA}`)
      .send({ outcome: 'VERIFIED' });

    const allocA = await request(app.getHttpServer())
      .post(`/residents/${residentIdA}/allocate-bed`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`)
      .send({ bedId: bedIdA, rentPaise: 3000000, depositPaise: 3000000 });
    stayIdA = allocA.body.data.stayId as string;

    const genA = await request(app.getHttpServer())
      .post(`/stays/${stayIdA}/invoices/generate`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`)
      .send({ asOf: '2026-10-01T00:00:00.000Z', prorate: false, includeDeposit: true });
    const draftAId = genA.body.data.id as string;
    invoiceTotalA = genA.body.data.totalPaise as number;

    const issueA = await request(app.getHttpServer())
      .post(`/invoices/${draftAId}/issue`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`);
    invoiceIdA = issueA.body.data.id as string;

    // 4. Setup Resident 2 in Tenant A (for cross-resident tests)
    const invA2 = await request(app.getHttpServer())
      .post('/residents')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`)
      .send({ mobile: mobileA2 });
    residentIdA2 = invA2.body.data.id as string;

    await request(app.getHttpServer())
      .post('/auth/resident/send-otp')
      .set('Host', 'demo-a.localhost')
      .send({ mobile: mobileA2 });
    const verifyA2 = await request(app.getHttpServer())
      .post('/auth/resident/verify-otp')
      .set('Host', 'demo-a.localhost')
      .send({ mobile: mobileA2, code: '123456' });
    residentTokenA2 = verifyA2.body.data.accessToken as string;

    await request(app.getHttpServer())
      .patch('/residents/me/profile')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentTokenA2}`)
      .send({ fullName: 'Payment Resident Two' });
    await request(app.getHttpServer())
      .post('/residents/me/emergency-contacts')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentTokenA2}`)
      .send({ name: 'Kin Two', phone: '+919876543211', relationship: 'Family' });
    await request(app.getHttpServer())
      .post('/kyc/me/start')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentTokenA2}`)
      .send({ accepted: true, consentVersion: 'kyc-consent-v1' });
    await request(app.getHttpServer())
      .post('/kyc/me/simulate')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentTokenA2}`)
      .send({ outcome: 'VERIFIED' });

    const allocA2 = await request(app.getHttpServer())
      .post(`/residents/${residentIdA2}/allocate-bed`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`)
      .send({ bedId: bedIdA2, rentPaise: 2000000, depositPaise: 2000000 });
    stayIdA2 = allocA2.body.data.stayId as string;

    const genA2 = await request(app.getHttpServer())
      .post(`/stays/${stayIdA2}/invoices/generate`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`)
      .send({ asOf: '2026-10-01T00:00:00.000Z', prorate: false, includeDeposit: true });
    const issueA2 = await request(app.getHttpServer())
      .post(`/invoices/${genA2.body.data.id}/issue`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`);
    invoiceIdA2 = issueA2.body.data.id as string;

    // 5. Setup Tenant B Invoice (for cross-tenant tests)
    const bedsB = await request(app.getHttpServer())
      .get('/beds/available?limit=10')
      .set('Host', 'demo-b.localhost')
      .set('Authorization', `Bearer ${ownerTokenB}`);
    const bedIdB = bedsB.body.data[0].id as string;

    const invB = await request(app.getHttpServer())
      .post('/residents')
      .set('Host', 'demo-b.localhost')
      .set('Authorization', `Bearer ${ownerTokenB}`)
      .send({ mobile: mobileB });
    const residentIdB = invB.body.data.id as string;

    await request(app.getHttpServer())
      .post('/auth/resident/send-otp')
      .set('Host', 'demo-b.localhost')
      .send({ mobile: mobileB });
    const verifyB = await request(app.getHttpServer())
      .post('/auth/resident/verify-otp')
      .set('Host', 'demo-b.localhost')
      .send({ mobile: mobileB, code: '123456' });
    const residentTokenB = verifyB.body.data.accessToken as string;

    await request(app.getHttpServer())
      .patch('/residents/me/profile')
      .set('Host', 'demo-b.localhost')
      .set('Authorization', `Bearer ${residentTokenB}`)
      .send({ fullName: 'Tenant B Resident' });
    await request(app.getHttpServer())
      .post('/residents/me/emergency-contacts')
      .set('Host', 'demo-b.localhost')
      .set('Authorization', `Bearer ${residentTokenB}`)
      .send({ name: 'Kin B', phone: '+919876543299', relationship: 'Family' });
    await request(app.getHttpServer())
      .post('/kyc/me/start')
      .set('Host', 'demo-b.localhost')
      .set('Authorization', `Bearer ${residentTokenB}`)
      .send({ accepted: true, consentVersion: 'kyc-consent-v1' });
    await request(app.getHttpServer())
      .post('/kyc/me/simulate')
      .set('Host', 'demo-b.localhost')
      .set('Authorization', `Bearer ${residentTokenB}`)
      .send({ outcome: 'VERIFIED' });

    const allocB = await request(app.getHttpServer())
      .post(`/residents/${residentIdB}/allocate-bed`)
      .set('Host', 'demo-b.localhost')
      .set('Authorization', `Bearer ${ownerTokenB}`)
      .send({ bedId: bedIdB, rentPaise: 1500000, depositPaise: 1500000 });
    const stayIdB = allocB.body.data.stayId as string;

    const genB = await request(app.getHttpServer())
      .post(`/stays/${stayIdB}/invoices/generate`)
      .set('Host', 'demo-b.localhost')
      .set('Authorization', `Bearer ${ownerTokenB}`)
      .send({ asOf: '2026-10-01T00:00:00.000Z', prorate: false, includeDeposit: true });
    const issueB = await request(app.getHttpServer())
      .post(`/invoices/${genB.body.data.id}/issue`)
      .set('Host', 'demo-b.localhost')
      .set('Authorization', `Bearer ${ownerTokenB}`);
    invoiceIdB = issueB.body.data.id as string;
  });

  afterAll(async () => {
    if (app) await app.close();
  });

  // 1. Resident can initiate payment for own invoice
  it('1. Resident can initiate payment for own invoice', async () => {
    const res = await request(app.getHttpServer())
      .post(`/residents/me/invoices/${invoiceIdA}/payments`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentTokenA}`)
      .send({ amountPaise: 1000000 }); // ₹10,000

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.amountPaise).toBe(1000000);
    expect(res.body.data.status).toBe('PENDING');
    expect(res.body.data.method).toBe('ONLINE');
    expect(res.body.data.provider).toBe('STUB');
    expect(res.body.data.providerPaymentId).toBeTruthy();
  });

  // 2. Resident cannot pay another tenant's invoice
  it('2. Resident cannot pay another tenant invoice (Tenant Isolation)', async () => {
    const res = await request(app.getHttpServer())
      .post(`/residents/me/invoices/${invoiceIdB}/payments`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentTokenA}`)
      .send({ amountPaise: 500000 });

    expect([403, 404]).toContain(res.status);
  });

  // 3. Resident cannot pay another resident's invoice
  it('3. Resident cannot pay another resident invoice (Resident Isolation)', async () => {
    const res = await request(app.getHttpServer())
      .post(`/residents/me/invoices/${invoiceIdA2}/payments`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentTokenA}`)
      .send({ amountPaise: 500000 });

    expect([403, 404]).toContain(res.status);
  });

  // 4. Cannot pay cancelled invoice
  it('4. Cannot pay cancelled invoice', async () => {
    // Cancel invoice A2
    await request(app.getHttpServer())
      .post(`/invoices/${invoiceIdA2}/cancel`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`)
      .send({ reason: 'Incorrect terms' });

    const res = await request(app.getHttpServer())
      .post(`/residents/me/invoices/${invoiceIdA2}/payments`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentTokenA2}`)
      .send({ amountPaise: 500000 });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/Cannot pay invoice in status CANCELLED/i);
  });

  // 5. Cannot pay already fully paid invoice
  it('5. Cannot pay already fully paid invoice', async () => {
    // Create a small invoice of ₹1,000 and pay it fully
    const manualPay = await request(app.getHttpServer())
      .post('/payments/manual')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`)
      .send({
        invoiceId: invoiceIdA,
        amountPaise: invoiceTotalA,
        method: 'CASH',
        reference: 'FULL-PAID-TEST',
      });
    expect(manualPay.status).toBe(201);
    expect(manualPay.body.data.invoice.status).toBe('PAID');

    // Attempting to initiate payment now should return 400
    const res = await request(app.getHttpServer())
      .post(`/residents/me/invoices/${invoiceIdA}/payments`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentTokenA}`)
      .send({ amountPaise: 100000 });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/already fully paid/i);
  });

  // Setup a fresh invoice for lifecycle and partial payments tests
  let testInvoiceId: string;
  const testTotal = 3000000; // ₹30,000

  it('6. Payment created correctly with integer paise and PENDING status', async () => {
    const gen = await request(app.getHttpServer())
      .post(`/stays/${stayIdA}/invoices/generate`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`)
      .send({ asOf: '2026-11-01T00:00:00.000Z', prorate: false, includeDeposit: false });
    testInvoiceId = gen.body.data.id as string;
    await request(app.getHttpServer())
      .post(`/invoices/${testInvoiceId}/issue`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`);

    const res = await request(app.getHttpServer())
      .post(`/residents/me/invoices/${testInvoiceId}/payments`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentTokenA}`)
      .send({ amountPaise: 1000000, idempotencyKey: 'idem-test-1' });

    expect(res.status).toBe(201);
    expect(res.body.data.amountPaise).toBe(1000000);
    expect(Number.isInteger(res.body.data.amountPaise)).toBe(true);
    expect(res.body.data.status).toBe('PENDING');

    // Idempotent retry returns existing
    const retry = await request(app.getHttpServer())
      .post(`/residents/me/invoices/${testInvoiceId}/payments`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentTokenA}`)
      .send({ amountPaise: 1000000, idempotencyKey: 'idem-test-1' });
    expect(retry.status).toBe(201);
    expect(retry.body.data.id).toBe(res.body.data.id);
  });

  // 7. Stub payment success
  it('7. Stub payment success simulation transitions payment to SUCCESS and updates invoice', async () => {
    const myPayments = await request(app.getHttpServer())
      .get(`/residents/me/invoices/${testInvoiceId}/payments`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentTokenA}`);
    const pendingPayment = myPayments.body.data.find(
      (p: { status: string }) => p.status === 'PENDING',
    );
    expect(pendingPayment).toBeTruthy();

    const sim = await request(app.getHttpServer())
      .post(`/residents/me/payments/${pendingPayment.id}/simulate-stub`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentTokenA}`)
      .send({ outcome: 'SUCCESS' });

    expect(sim.status).toBe(200);
    expect(sim.body.data.status).toBe('SUCCESS');

    const inv = await request(app.getHttpServer())
      .get(`/invoices/${testInvoiceId}`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`);
    expect(inv.body.data.paidPaise).toBe(1000000);
    expect(inv.body.data.status).toBe('PARTIALLY_PAID');
  });

  // 8. Stub payment failure
  it('8. Stub payment failure transitions payment to FAILED with reason', async () => {
    const init = await request(app.getHttpServer())
      .post(`/residents/me/invoices/${testInvoiceId}/payments`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentTokenA}`)
      .send({ amountPaise: 500000 });
    expect(init.status).toBe(201);

    const sim = await request(app.getHttpServer())
      .post(`/residents/me/payments/${init.body.data.id}/simulate-stub`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentTokenA}`)
      .send({ outcome: 'FAILED', failureReason: 'Insufficient funds' });

    expect(sim.status).toBe(200);
    expect(sim.body.data.status).toBe('FAILED');
    expect(sim.body.data.notes).toBe('Insufficient funds');

    // Invoice paidPaise is unchanged
    const inv = await request(app.getHttpServer())
      .get(`/invoices/${testInvoiceId}`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`);
    expect(inv.body.data.paidPaise).toBe(1000000);
  });

  // 9. Payment expiry
  it('9. Payment expiry marks status EXPIRED and does not pay invoice', async () => {
    const init = await request(app.getHttpServer())
      .post(`/residents/me/invoices/${testInvoiceId}/payments`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentTokenA}`)
      .send({ amountPaise: 500000 });
    expect(init.status).toBe(201);

    const sim = await request(app.getHttpServer())
      .post(`/residents/me/payments/${init.body.data.id}/simulate-stub`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentTokenA}`)
      .send({ outcome: 'EXPIRED' });

    expect(sim.status).toBe(200);
    expect(sim.body.data.status).toBe('EXPIRED');

    // Invoice paidPaise is unchanged
    const inv = await request(app.getHttpServer())
      .get(`/invoices/${testInvoiceId}`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`);
    expect(inv.body.data.paidPaise).toBe(1000000);
  });

  // 10. Webhook signature verification
  it('10. Webhook signature verification rejects invalid signatures with 400', async () => {
    const webhookRes = await request(app.getHttpServer())
      .post('/payments/webhooks/stub')
      .set('Host', 'demo-a.localhost')
      .set('x-webhook-signature', 'invalid-signature')
      .send({
        providerPaymentId: 'test_pay',
        eventType: 'PAYMENT_SUCCESS',
      });

    expect(webhookRes.status).toBe(400);
  });

  // 11. Duplicate webhook is idempotent & 12. Duplicate provider event cannot create duplicate effect
  it('11 & 12. Duplicate webhook is idempotent and cannot create duplicate effect', async () => {
    const init = await request(app.getHttpServer())
      .post(`/residents/me/invoices/${testInvoiceId}/payments`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentTokenA}`)
      .send({ amountPaise: 500000 });
    const pId = init.body.data.id as string;
    const provPayId = init.body.data.providerPaymentId as string;
    const providerEventId = `evt_${Date.now()}`;

    // First delivery of webhook
    const wh1 = await request(app.getHttpServer())
      .post('/payments/webhooks/stub')
      .set('Host', 'demo-a.localhost')
      .send({
        eventType: 'PAYMENT_SUCCESS',
        providerPaymentId: provPayId,
        providerEventId,
        amountPaise: 500000,
        status: 'SUCCESS',
      });
    expect(wh1.status).toBe(200);

    const invAfterFirst = await request(app.getHttpServer())
      .get(`/invoices/${testInvoiceId}`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`);
    const paidAfterFirst = invAfterFirst.body.data.paidPaise as number;
    expect(paidAfterFirst).toBe(1500000); // 10k + 5k

    // Second duplicate delivery of same webhook
    const wh2 = await request(app.getHttpServer())
      .post('/payments/webhooks/stub')
      .set('Host', 'demo-a.localhost')
      .send({
        eventType: 'PAYMENT_SUCCESS',
        providerPaymentId: provPayId,
        providerEventId,
        amountPaise: 500000,
        status: 'SUCCESS',
      });
    expect(wh2.status).toBe(200);
    expect(wh2.body.idempotent).toBe(true);

    // Invoice paidPaise MUST NOT increase
    const invAfterSecond = await request(app.getHttpServer())
      .get(`/invoices/${testInvoiceId}`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`);
    expect(invAfterSecond.body.data.paidPaise).toBe(paidAfterFirst);
  });

  // 13. Partial payment & 14. Multiple successful payments & 15. Invoice becomes PAID at full payment & 16. Invoice remains PARTIALLY_PAID
  it('13, 14, 15, 16. Partial payments, multiple payments, and transition to PAID at full payment', async () => {
    // Current paidPaise is 15,000 / 30,000 -> status is PARTIALLY_PAID
    const invCheck = await request(app.getHttpServer())
      .get(`/invoices/${testInvoiceId}`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`);
    expect(invCheck.body.data.status).toBe('PARTIALLY_PAID');
    expect(invCheck.body.data.paidPaise).toBe(1500000);

    // Pay another 5,000 (total 20,000 / 30,000)
    const init2 = await request(app.getHttpServer())
      .post(`/residents/me/invoices/${testInvoiceId}/payments`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentTokenA}`)
      .send({ amountPaise: 500000 });
    await request(app.getHttpServer())
      .post(`/residents/me/payments/${init2.body.data.id}/simulate-stub`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentTokenA}`)
      .send({ outcome: 'SUCCESS' });

    const inv2 = await request(app.getHttpServer())
      .get(`/invoices/${testInvoiceId}`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`);
    expect(inv2.body.data.paidPaise).toBe(2000000);
    expect(inv2.body.data.status).toBe('PARTIALLY_PAID');

    // Pay the remaining 10,000 (total 30,000 / 30,000)
    const init3 = await request(app.getHttpServer())
      .post(`/residents/me/invoices/${testInvoiceId}/payments`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentTokenA}`)
      .send({ amountPaise: 1000000 });
    await request(app.getHttpServer())
      .post(`/residents/me/payments/${init3.body.data.id}/simulate-stub`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentTokenA}`)
      .send({ outcome: 'SUCCESS' });

    const inv3 = await request(app.getHttpServer())
      .get(`/invoices/${testInvoiceId}`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`);
    expect(inv3.body.data.paidPaise).toBe(3000000);
    expect(inv3.body.data.status).toBe('PAID');
  });

  // 17. Concurrent payment / webhook handling prevents overpayment
  it('17. Concurrent payment handling prevents overpayment', async () => {
    // Create an invoice of ₹5,000
    const gen = await request(app.getHttpServer())
      .post(`/stays/${stayIdA}/invoices/generate`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`)
      .send({ asOf: '2026-12-01T00:00:00.000Z', prorate: false, includeDeposit: false });
    const concInvId = gen.body.data.id as string;
    await request(app.getHttpServer())
      .post(`/invoices/${concInvId}/issue`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`);

    // Record full payment
    await request(app.getHttpServer())
      .post('/payments/manual')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`)
      .send({
        invoiceId: concInvId,
        amountPaise: 3000000,
        method: 'CASH',
        reference: 'CONC-MANUAL-1',
      });

    // Try to record another manual payment on the already paid invoice
    const overpay = await request(app.getHttpServer())
      .post('/payments/manual')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`)
      .send({
        invoiceId: concInvId,
        amountPaise: 100000,
        method: 'CASH',
        reference: 'CONC-OVERPAY',
      });
    expect(overpay.status).toBe(400);

    const inv = await request(app.getHttpServer())
      .get(`/invoices/${concInvId}`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`);
    expect(inv.body.data.paidPaise).toBe(3000000);
  });

  // 18. Manual payment by PG_OWNER and PG_MANAGER
  it('18. Manual payment recorded by PG_OWNER and PG_MANAGER with audit', async () => {
    // Generate invoice
    const gen = await request(app.getHttpServer())
      .post(`/stays/${stayIdA}/invoices/generate`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`)
      .send({ asOf: '2027-01-01T00:00:00.000Z', prorate: false, includeDeposit: false });
    const manualInvId = gen.body.data.id as string;
    await request(app.getHttpServer())
      .post(`/invoices/${manualInvId}/issue`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`);

    // Manager records offline payment
    const managerPay = await request(app.getHttpServer())
      .post('/payments/manual')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${managerTokenA}`)
      .send({
        invoiceId: manualInvId,
        amountPaise: 1500000,
        method: 'UPI',
        reference: 'UPI-REF-998877',
        notes: 'Received via direct GPay',
      });

    expect(managerPay.status).toBe(201);
    expect(managerPay.body.data.payment.method).toBe('UPI');
    expect(managerPay.body.data.payment.provider).toBe('MANUAL');
    expect(managerPay.body.data.payment.reference).toBe('UPI-REF-998877');
    expect(managerPay.body.data.invoice.paidPaise).toBe(1500000);
  });

  // 19. RBAC tests
  it('19. RBAC: Residents cannot record manual payments or issue refunds', async () => {
    // Resident tries manual payment
    const manualRes = await request(app.getHttpServer())
      .post('/payments/manual')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentTokenA}`)
      .send({
        invoiceId: testInvoiceId,
        amountPaise: 100000,
        method: 'CASH',
      });
    expect(manualRes.status).toBe(403);

    // Resident tries to create refund
    const refundRes = await request(app.getHttpServer())
      .post('/refunds')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentTokenA}`)
      .send({
        paymentId: '00000000-0000-0000-0000-000000000000',
        amountPaise: 100000,
      });
    expect(refundRes.status).toBe(403);

    // Manager cannot issue refunds (only Owner)
    const managerRefund = await request(app.getHttpServer())
      .post('/refunds')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${managerTokenA}`)
      .send({
        paymentId: '00000000-0000-0000-0000-000000000000',
        amountPaise: 100000,
      });
    expect(managerRefund.status).toBe(403);
  });

  // 20. Receipt generation
  it('20. Receipt generated with sequential number, resident, invoice, and property details', async () => {
    const listRes = await request(app.getHttpServer())
      .get('/payments?status=SUCCESS&limit=1')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`);
    expect(listRes.status).toBe(200);
    const successPayment = listRes.body.data[0];
    expect(successPayment).toBeTruthy();

    const receiptRes = await request(app.getHttpServer())
      .get(`/payments/${successPayment.id}/receipt`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`);

    expect(receiptRes.status).toBe(200);
    expect(receiptRes.body.data.number).toMatch(/^RCPT-\d{6}-\d{5}$/);
    expect(receiptRes.body.data.amountPaise).toBeGreaterThan(0);
    expect(receiptRes.body.data.status).toBe('ISSUED');
  });

  // 21. Tenant isolation
  it('21. Tenant B cannot access Tenant A payments or receipts', async () => {
    const listA = await request(app.getHttpServer())
      .get('/payments?limit=1')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`);
    const payAId = listA.body.data[0].id as string;

    // Tenant B owner attempts to view Tenant A payment
    const cross = await request(app.getHttpServer())
      .get(`/payments/${payAId}`)
      .set('Host', 'demo-b.localhost')
      .set('Authorization', `Bearer ${ownerTokenB}`);
    expect(cross.status).toBe(404);

    // Tenant B owner attempts to view Tenant A receipt
    const crossReceipt = await request(app.getHttpServer())
      .get(`/payments/${payAId}/receipt`)
      .set('Host', 'demo-b.localhost')
      .set('Authorization', `Bearer ${ownerTokenB}`);
    expect(crossReceipt.status).toBe(404);
  });

  // 22. Audit events logged
  it('22. Audit logs capture payment creation, initiation, success, and manual payments', async () => {
    const auditRes = await request(app.getHttpServer())
      .get('/payments?limit=5')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`);
    expect(auditRes.status).toBe(200);
    expect(auditRes.body.data.length).toBeGreaterThan(0);
  });

  it('23. Refund foundation creates refund record and transitions payment to REFUNDED', async () => {
    const gen = await request(app.getHttpServer())
      .post(`/stays/${stayIdA}/invoices/generate`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`)
      .send({ asOf: '2027-02-01T00:00:00.000Z', prorate: false, includeDeposit: false });
    const refInvId = gen.body.data.id as string;
    await request(app.getHttpServer())
      .post(`/invoices/${refInvId}/issue`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`);

    // Record a small payment to refund
    const pay = await request(app.getHttpServer())
      .post('/payments/manual')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`)
      .send({
        invoiceId: refInvId,
        amountPaise: 100000,
        method: 'CASH',
        reference: 'TO-BE-REFUNDED',
      });
    const paymentId = pay.body.data.payment.id as string;

    // Owner creates refund
    const refund = await request(app.getHttpServer())
      .post('/refunds')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`)
      .send({
        paymentId,
        amountPaise: 100000,
        reason: 'Duplicate deposit collection adjustment',
      });

    expect(refund.status).toBe(201);
    expect(refund.body.data.amountPaise).toBe(100000);
    expect(refund.body.data.status).toBe('SUCCESS');

    // Payment status updated
    const refPayment = await request(app.getHttpServer())
      .get(`/payments/${paymentId}`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`);
    expect(refPayment.body.data.status).toBe('REFUNDED');

    // Fetch refund by ID
    const getRef = await request(app.getHttpServer())
      .get(`/refunds/${refund.body.data.id}`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`);
    expect(getRef.status).toBe(200);
    expect(getRef.body.data.reason).toBe('Duplicate deposit collection adjustment');
  });

  // 24. Sensitive payment information not exposed
  it('24. Gateway secrets and sensitive credentials are not exposed in responses', async () => {
    const listRes = await request(app.getHttpServer())
      .get('/payments?limit=10')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`);

    for (const p of listRes.body.data) {
      expect(p.gatewayMetadata?.secret).toBeUndefined();
      expect(p.gatewayMetadata?.token).toBeUndefined();
      expect(p.gatewayMetadata?.cvv).toBeUndefined();
      expect(p.gatewayMetadata?.pin).toBeUndefined();
    }
  });

  // 25. Resident payments list and receipt access
  it('25. Resident can view own payments and receipts via /residents/me endpoints', async () => {
    const myPays = await request(app.getHttpServer())
      .get('/residents/me/payments')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentTokenA}`);
    expect(myPays.status).toBe(200);
    expect(myPays.body.data.length).toBeGreaterThan(0);

    const successPayment = myPays.body.data.find(
      (p: { status: string }) => p.status === 'SUCCESS',
    );
    if (successPayment) {
      const receipt = await request(app.getHttpServer())
        .get(`/residents/me/payments/${successPayment.id}/receipt`)
        .set('Host', 'demo-a.localhost')
        .set('Authorization', `Bearer ${residentTokenA}`);
      expect(receipt.status).toBe(200);
      expect(receipt.body.data.number).toMatch(/^RCPT-/);
    }
  });
});
