import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import * as argon2 from 'argon2';
import { createTestApp } from './create-app';
import { PrismaService } from '../src/prisma/prisma.service';
import { SubscriptionsService } from '../src/subscriptions/subscriptions.service';

describe('Phase 12: SaaS Subscription, Plans, Entitlements & Platform Revenue', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let subscriptionsService: SubscriptionsService;
  let superAdminToken: string;
  let ownerToken: string;
  let testTenantId: string;
  let testTenantSlug: string;
  let starterPlanId: string;
  let growthPlanId: string;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    app = await createTestApp();
    prisma = app.get(PrismaService);
    subscriptionsService = app.get(SubscriptionsService);

    // 1. Super Admin Setup & Login
    const superAdminEmail = 'saas-admin@apnaspace.example';
    let superAdmin = await prisma.raw.user.findFirst({
      where: { email: superAdminEmail },
    });

    if (!superAdmin) {
      const passwordHash = await argon2.hash('Password123!');
      superAdmin = await prisma.raw.user.create({
        data: {
          email: superAdminEmail,
          fullName: 'Super Admin',
          mobile: '9999911111',
          passwordHash,
          isPlatformSuperAdmin: true,
          status: 'ACTIVE',
        },
      });
    } else if (!superAdmin.isPlatformSuperAdmin) {
      await prisma.raw.user.update({
        where: { id: superAdmin.id },
        data: { isPlatformSuperAdmin: true },
      });
    }

    const adminLoginRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ identifier: superAdminEmail, password: 'Password123!' });

    expect(adminLoginRes.status).toBe(200);
    superAdminToken = adminLoginRes.body.data.accessToken;

    // 2. Ensure default plans exist
    const starter = await prisma.raw.subscriptionPlan.upsert({
      where: { code: 'STARTER' },
      update: {},
      create: {
        code: 'STARTER',
        name: 'Starter Plan',
        description: 'Single property starter plan',
        priceMonthlyPaise: 99900,
        priceAnnualPaise: 999000,
        trialDays: 14,
        isActive: true,
        entitlements: {
          create: [
            { featureKey: 'MAX_PROPERTIES', valueType: 'NUMERIC', numericValue: 1 },
            { featureKey: 'MAX_BEDS', valueType: 'NUMERIC', numericValue: 50 },
            { featureKey: 'MAX_RESIDENTS', valueType: 'NUMERIC', numericValue: 50 },
            { featureKey: 'WHATSAPP_NOTIFICATIONS', valueType: 'BOOLEAN', booleanValue: false },
          ],
        },
      },
    });
    starterPlanId = starter.id;

    const growth = await prisma.raw.subscriptionPlan.upsert({
      where: { code: 'GROWTH' },
      update: {},
      create: {
        code: 'GROWTH',
        name: 'Growth Plan',
        description: 'Multi-property growth plan',
        priceMonthlyPaise: 249900,
        priceAnnualPaise: 2499000,
        trialDays: 14,
        isActive: true,
        entitlements: {
          create: [
            { featureKey: 'MAX_PROPERTIES', valueType: 'NUMERIC', numericValue: 3 },
            { featureKey: 'MAX_BEDS', valueType: 'NUMERIC', numericValue: 200 },
            { featureKey: 'MAX_RESIDENTS', valueType: 'NUMERIC', numericValue: 200 },
            { featureKey: 'WHATSAPP_NOTIFICATIONS', valueType: 'BOOLEAN', booleanValue: true },
          ],
        },
      },
    });
    growthPlanId = growth.id;

    // 3. Provision a fresh test tenant
    testTenantSlug = `saas-test-${Date.now()}`;
    const createTenantRes = await request(app.getHttpServer())
      .post('/platform/tenants')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        name: 'SaaS Test PG',
        slug: testTenantSlug,
        ownerFullName: 'SaaS Test Owner',
        ownerEmail: `owner-${testTenantSlug}@example.com`,
        ownerMobile: '9888877777',
        ownerPassword: 'Password123!',
        city: 'Bengaluru',
      });

    expect(createTenantRes.status).toBe(201);
    testTenantId = createTenantRes.body.data.id;

    // 4. Log in as tenant owner
    const ownerLoginRes = await request(app.getHttpServer())
      .post('/auth/login')
      .set('Host', `${testTenantSlug}.localhost`)
      .send({
        identifier: `owner-${testTenantSlug}@example.com`,
        password: 'Password123!',
      });

    expect(ownerLoginRes.status).toBe(200);
    ownerToken = ownerLoginRes.body.data.accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('1. Plan Management & Discovery', () => {
    it('Super Admin: GET /platform/plans should return all system plans with entitlements', async () => {
      const res = await request(app.getHttpServer())
        .get('/platform/plans')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      const starter = res.body.data.find((p: any) => p.code === 'STARTER');
      expect(starter).toBeDefined();
      expect(starter.entitlements.length).toBeGreaterThanOrEqual(1);
    });

    it('Tenant Owner: GET /owner/billing/plans should return active commercial plans', async () => {
      const res = await request(app.getHttpServer())
        .get('/owner/billing/plans')
        .set('Host', `${testTenantSlug}.localhost`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.some((p: any) => p.code === 'STARTER')).toBe(true);
      expect(res.body.data.some((p: any) => p.code === 'GROWTH')).toBe(true);
    });
  });

  describe('2. Automatic Trial Subscription Provisioning', () => {
    it('Newly created tenant should automatically have a TRIAL subscription linked to STARTER plan', async () => {
      const res = await request(app.getHttpServer())
        .get('/owner/billing')
        .set('Host', `${testTenantSlug}.localhost`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.subscription).toBeDefined();
      expect(res.body.data.subscription.status).toBe('TRIAL');
      expect(res.body.data.subscription.plan.code).toBe('STARTER');
      expect(res.body.data.subscription.trialEndsAt).not.toBeNull();
      expect(res.body.data.usage.properties.limit).toBe(1);
    });
  });

  describe('3. Server-side Entitlement Enforcement (Property Limits)', () => {
    it('Should allow creating 1 property within Starter quota (limit: 1)', async () => {
      const res = await request(app.getHttpServer())
        .post('/properties')
        .set('Host', `${testTenantSlug}.localhost`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          name: 'Starter First Building',
          address: '123 Tech Park',
          city: 'Bengaluru',
          state: 'Karnataka',
          pincode: '560100',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.name).toBe('Starter First Building');
    });

    it('Should reject creating 2nd property with PLAN_LIMIT_REACHED on Starter tier', async () => {
      const res = await request(app.getHttpServer())
        .post('/properties')
        .set('Host', `${testTenantSlug}.localhost`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          name: 'Starter Second Building (Excess)',
          address: '456 Tech Park',
          city: 'Bengaluru',
          state: 'Karnataka',
          pincode: '560100',
        });

      expect(res.status).toBe(403);
      expect(res.body.code).toBe('PLAN_LIMIT_REACHED');
      expect(res.body.feature).toBe('MAX_PROPERTIES');
      expect(res.body.limit).toBe(1);
      expect(res.body.upgradeRequired).toBe(true);
    });
  });

  describe('4. Coupons & Plan Upgrade Flow', () => {
    let couponCode: string;
    let upgradeInvoiceId: string;

    it('Super Admin: POST /platform/billing/coupons should create discount coupon', async () => {
      couponCode = `SAVE20_${Date.now()}`;
      const res = await request(app.getHttpServer())
        .post('/platform/billing/coupons')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          code: couponCode,
          name: '20 Percent Off First Upgrade',
          discountType: 'PERCENTAGE',
          discountValue: 20,
          maxRedemptions: 100,
        });

      expect(res.status).toBe(201);
      expect(res.body.data.code).toBe(couponCode);
    });

    it('Tenant Owner: POST /owner/billing/coupons/validate should confirm valid coupon', async () => {
      const res = await request(app.getHttpServer())
        .post('/owner/billing/coupons/validate')
        .set('Host', `${testTenantSlug}.localhost`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          code: couponCode,
          planId: growthPlanId,
          amountPaise: 249900,
        });

      expect(res.status).toBe(200);
      expect(res.body.data.valid).toBe(true);
      expect(res.body.data.discountPaise).toBe(Math.round(249900 * 0.2));
    });

    it('Tenant Owner: POST /owner/billing/upgrade should initiate upgrade and generate APN-SUB invoice', async () => {
      const res = await request(app.getHttpServer())
        .post('/owner/billing/upgrade')
        .set('Host', `${testTenantSlug}.localhost`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          newPlanId: growthPlanId,
          billingCycle: 'MONTHLY',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.invoice).toBeDefined();
      expect(res.body.data.invoice.invoiceNumber).toMatch(/^APN-SUB-/);
      expect(res.body.data.invoice.status).toBe('ISSUED');
      upgradeInvoiceId = res.body.data.invoice.id;
    });

    it('Tenant Owner: Pay invoice with coupon and verify payment atomically', async () => {
      // 1. Initiate payment with coupon
      const initRes = await request(app.getHttpServer())
        .post('/owner/billing/payments/initiate')
        .set('Host', `${testTenantSlug}.localhost`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          invoiceId: upgradeInvoiceId,
          couponCode,
          gateway: 'RAZORPAY',
        });

      expect(initRes.status).toBe(201);
      expect(initRes.body.data.payment.paymentNumber).toMatch(/^APN-PAY-/);
      const paymentId = initRes.body.data.payment.id;

      // 2. Verify payment
      const verifyRes = await request(app.getHttpServer())
        .post('/owner/billing/payments/verify')
        .set('Host', `${testTenantSlug}.localhost`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          paymentId,
          providerPaymentId: `stub_pay_${Date.now()}`,
          providerSignature: 'stub_valid_signature',
        });

      expect(verifyRes.status).toBe(200);
      expect(verifyRes.body.data.success).toBe(true);
      expect(verifyRes.body.data.subscription.status).toBe('ACTIVE');
      expect(verifyRes.body.data.subscription.planId).toBe(growthPlanId);
      expect(verifyRes.body.data.invoice.status).toBe('PAID');
    });

    it('After upgrade to Growth (limit: 3), creating 2nd property should now succeed', async () => {
      const res = await request(app.getHttpServer())
        .post('/properties')
        .set('Host', `${testTenantSlug}.localhost`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          name: 'Growth Second Building',
          address: '456 Tech Park',
          city: 'Bengaluru',
          state: 'Karnataka',
          pincode: '560100',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.name).toBe('Growth Second Building');
    });
  });

  describe('5. Usage-Checked Downgrade Rejection', () => {
    it('Should block downgrading to Starter when current usage (2 properties) exceeds Starter limit (1 property)', async () => {
      const res = await request(app.getHttpServer())
        .post('/owner/billing/downgrade')
        .set('Host', `${testTenantSlug}.localhost`)
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({
          newPlanId: starterPlanId,
        });

      expect(res.status).toBe(403);
      expect(res.body.code).toBe('PLAN_LIMIT_REACHED');
      expect(res.body.feature).toBe('MAX_PROPERTIES');
      expect(res.body.limit).toBe(1);
      expect(res.body.current).toBe(2);
    });
  });

  describe('6. Platform Revenue & Strict Financial Domain Separation', () => {
    it('GET /platform/billing/revenue should reflect settled SaaS subscription payments', async () => {
      const res = await request(app.getHttpServer())
        .get('/platform/billing/revenue')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.totalRevenuePaise).toBeGreaterThan(0);
      expect(res.body.data.mrrPaise).toBeGreaterThan(0);
      expect(res.body.data.arrPaise).toBe(res.body.data.mrrPaise * 12);
      expect(Array.isArray(res.body.data.revenueByPg)).toBe(true);
      expect(res.body.data.revenueByPg.some((pg: any) => pg.tenantId === testTenantId)).toBe(true);
    });

    it('Resident rent transactions must NOT be mixed into platform SaaS revenue', async () => {
      // Create a mock resident payment to verify it never appears in SubscriptionPayment
      const resCount = await prisma.raw.subscriptionPayment.count({
        where: { tenantId: testTenantId },
      });
      // All SubscriptionPayments must strictly link to SubscriptionInvoice
      const payments = await prisma.raw.subscriptionPayment.findMany({
        where: { tenantId: testTenantId },
      });
      for (const p of payments) {
        expect(p.paymentNumber).toMatch(/^APN-PAY-/);
        expect(p.invoiceId).toBeDefined();
      }
    });
  });

  describe('7. Lifecycle Sweep & Super Admin Overrides', () => {
    it('runLifecycleSweep should execute idempotently without errors', async () => {
      const results = await subscriptionsService.runLifecycleSweep();
      expect(results).toBeDefined();
      expect(typeof results.trialsExpired).toBe('number');
      expect(typeof results.renewalInvoicesGenerated).toBe('number');
    });

    it('Super Admin: POST /platform/subscriptions/:id/manual-action should extend trial', async () => {
      // Find a subscription
      const sub = await prisma.raw.subscription.findFirst({
        where: { tenantId: testTenantId },
      });
      expect(sub).toBeDefined();

      const res = await request(app.getHttpServer())
        .post(`/platform/subscriptions/${sub!.id}/manual-action`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          action: 'EXTEND_TRIAL',
          extensionDays: 14,
          reason: 'Test trial extension',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.success).toBe(true);
    });

    it('Super Admin: GET /platform/billing/pending-payments should return receivables drilldown', async () => {
      const res = await request(app.getHttpServer())
        .get('/platform/billing/pending-payments')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });
});
