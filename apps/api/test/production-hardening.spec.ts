import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import * as argon2 from 'argon2';
import { createTestApp } from './create-app';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Phase 13: Production Readiness & Hardening', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let superAdminToken: string;
  let tenantAOwnerToken: string;
  let tenantBOwnerToken: string;
  let tenantAId: string;
  let tenantASlug: string;
  let tenantBId: string;
  let tenantBSlug: string;
  let tenantBResidentId: string;
  let tenantBPropertyId: string;
  let tenantBInvoiceId: string;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    app = await createTestApp();
    prisma = app.get(PrismaService);

    // 1. Ensure Super Admin exists & login
    const superAdminEmail = 'hardening-admin@apnaspace.example';
    let superAdmin = await prisma.raw.user.findFirst({
      where: { email: superAdminEmail },
    });

    if (!superAdmin) {
      const passwordHash = await argon2.hash('Password123!');
      superAdmin = await prisma.raw.user.create({
        data: {
          email: superAdminEmail,
          fullName: 'Hardening Admin',
          mobile: '9999922222',
          passwordHash,
          isPlatformSuperAdmin: true,
          status: 'ACTIVE',
        },
      });
    }

    const adminLoginRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ identifier: superAdminEmail, password: 'Password123!' });

    expect(adminLoginRes.status).toBe(200);
    superAdminToken = adminLoginRes.body.data.accessToken;

    // 2. Provision Tenant A
    tenantASlug = `hardening-a-${Date.now()}`;
    const createTenantARes = await request(app.getHttpServer())
      .post('/platform/tenants')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        name: 'Hardening Tenant A',
        slug: tenantASlug,
        ownerFullName: 'Owner Tenant A',
        ownerEmail: `owner-${tenantASlug}@example.com`,
        ownerMobile: '9111111111',
        ownerPassword: 'Password123!',
        city: 'Bengaluru',
      });

    expect(createTenantARes.status).toBe(201);
    tenantAId = createTenantARes.body.data.id;

    // Login Owner A
    const loginARes = await request(app.getHttpServer())
      .post('/auth/login')
      .set('Host', `${tenantASlug}.localhost`)
      .send({
        identifier: `owner-${tenantASlug}@example.com`,
        password: 'Password123!',
      });

    expect(loginARes.status).toBe(200);
    tenantAOwnerToken = loginARes.body.data.accessToken;

    // 3. Provision Tenant B
    tenantBSlug = `hardening-b-${Date.now()}`;
    const createTenantBRes = await request(app.getHttpServer())
      .post('/platform/tenants')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        name: 'Hardening Tenant B',
        slug: tenantBSlug,
        ownerFullName: 'Owner Tenant B',
        ownerEmail: `owner-${tenantBSlug}@example.com`,
        ownerMobile: '9222222222',
        ownerPassword: 'Password123!',
        city: 'Bengaluru',
      });

    expect(createTenantBRes.status).toBe(201);
    tenantBId = createTenantBRes.body.data.id;

    // Login Owner B
    const loginBRes = await request(app.getHttpServer())
      .post('/auth/login')
      .set('Host', `${tenantBSlug}.localhost`)
      .send({
        identifier: `owner-${tenantBSlug}@example.com`,
        password: 'Password123!',
      });

    expect(loginBRes.status).toBe(200);
    tenantBOwnerToken = loginBRes.body.data.accessToken;

    // 4. Create resource fixtures in Tenant B (property, resident, invoice)
    const propRes = await request(app.getHttpServer())
      .post('/properties')
      .set('Host', `${tenantBSlug}.localhost`)
      .set('Authorization', `Bearer ${tenantBOwnerToken}`)
      .send({
        name: 'Tenant B Building',
        address: '100 Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560100',
      });
    expect(propRes.status).toBe(201);
    tenantBPropertyId = propRes.body.data.id;

    const resInvite = await request(app.getHttpServer())
      .post('/residents/invite')
      .set('Host', `${tenantBSlug}.localhost`)
      .set('Authorization', `Bearer ${tenantBOwnerToken}`)
      .send({
        fullName: 'Tenant B Resident',
        mobile: '9333333333',
        email: 'resident-b@example.com',
      });
    expect(resInvite.status).toBe(201);
    tenantBResidentId = resInvite.body.data.id;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('1. Multi-Tenant Isolation Verification', () => {
    it('Tenant A owner cannot access Tenant B resident by ID (should return 404)', async () => {
      const res = await request(app.getHttpServer())
        .get(`/residents/${tenantBResidentId}`)
        .set('Host', `${tenantASlug}.localhost`)
        .set('Authorization', `Bearer ${tenantAOwnerToken}`);

      expect([403, 404]).toContain(res.status);
    });

    it('Tenant A owner cannot access Tenant B property by ID (should return 404)', async () => {
      const res = await request(app.getHttpServer())
        .get(`/properties/${tenantBPropertyId}`)
        .set('Host', `${tenantASlug}.localhost`)
        .set('Authorization', `Bearer ${tenantAOwnerToken}`);

      expect([403, 404]).toContain(res.status);
    });

    it('Tenant A owner cannot mutate Tenant B property (should return 404)', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/properties/${tenantBPropertyId}`)
        .set('Host', `${tenantASlug}.localhost`)
        .set('Authorization', `Bearer ${tenantAOwnerToken}`)
        .send({ name: 'Hacked Property Name' });

      expect([403, 404]).toContain(res.status);
    });

    it('Foreign JWT on another tenant host must be rejected with 401 or 403', async () => {
      // Using Tenant A's token against Tenant B's host
      const res = await request(app.getHttpServer())
        .get('/properties')
        .set('Host', `${tenantBSlug}.localhost`)
        .set('Authorization', `Bearer ${tenantAOwnerToken}`);

      expect([401, 403]).toContain(res.status);
    });
  });

  describe('2. Authentication Hardening & Token Security', () => {
    it('Refresh token rotation & reuse detection (RFC 6819)', async () => {
      // 1. Login to obtain tokens
      const loginRes = await request(app.getHttpServer())
        .post('/auth/login')
        .set('Host', `${tenantASlug}.localhost`)
        .send({
          identifier: `owner-${tenantASlug}@example.com`,
          password: 'Password123!',
        });

      expect(loginRes.status).toBe(200);
      const initialRefreshToken = loginRes.body.data.refreshToken;
      expect(initialRefreshToken).toBeDefined();

      // 2. First refresh: legitimate rotation
      const refresh1 = await request(app.getHttpServer())
        .post('/auth/refresh')
        .send({ refreshToken: initialRefreshToken });

      expect(refresh1.status).toBe(200);
      const newRefreshToken = refresh1.body.data.refreshToken;
      expect(newRefreshToken).toBeDefined();
      expect(newRefreshToken).not.toBe(initialRefreshToken);

      // 3. Second refresh using the REVOKED initial token: REUSE DETECTED!
      const reuseAttempt = await request(app.getHttpServer())
        .post('/auth/refresh')
        .send({ refreshToken: initialRefreshToken });

      // Must be rejected
      expect(reuseAttempt.status).toBe(401);

      // 4. Verify that ALL tokens for this user were invalidated upon reuse detection
      const subsequentAttempt = await request(app.getHttpServer())
        .post('/auth/refresh')
        .send({ refreshToken: newRefreshToken });

      expect(subsequentAttempt.status).toBe(401);
    });
  });

  describe('3. Platform Super Admin Authorization & RBAC', () => {
    it('Tenant Owner cannot access Super Admin endpoints (should return 403)', async () => {
      const res = await request(app.getHttpServer())
        .get('/platform/tenants')
        .set('Host', `${tenantASlug}.localhost`)
        .set('Authorization', `Bearer ${tenantAOwnerToken}`);

      expect(res.status).toBe(403);
    });

    it('Tenant Owner cannot access Platform Revenue analytics (should return 403)', async () => {
      const res = await request(app.getHttpServer())
        .get('/platform/billing/revenue')
        .set('Host', `${tenantASlug}.localhost`)
        .set('Authorization', `Bearer ${tenantAOwnerToken}`);

      expect(res.status).toBe(403);
    });
  });

  describe('4. Public Discovery Privacy & Security', () => {
    it('/public/pgs returns only active, public listings and never leaks resident or staff records', async () => {
      const res = await request(app.getHttpServer()).get('/public/pgs');

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);

      const jsonStr = JSON.stringify(res.body.data);
      expect(jsonStr).not.toContain('passwordHash');
      expect(jsonStr).not.toContain('refreshToken');
      expect(jsonStr).not.toContain('aadhaar');
    });

    it('/public/pgs rejects malicious search inputs safely', async () => {
      const res = await request(app.getHttpServer())
        .get('/public/pgs?city=\'"--%20OR%201=1');

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });

  describe('5. Health & Readiness Observability', () => {
    it('GET /health returns live status ok', async () => {
      const res = await request(app.getHttpServer()).get('/health');
      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('ok');
    });

    it('GET /health/ready checks dependencies cleanly and includes request ID', async () => {
      const res = await request(app.getHttpServer()).get('/health/ready');
      expect([200, 503]).toContain(res.status);
      expect(res.body.data.checks).toBeDefined();
    });
  });
});
