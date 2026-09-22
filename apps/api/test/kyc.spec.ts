import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './create-app';

describe('resident KYC', () => {
  let app: INestApplication;
  let ownerToken: string;
  let betaToken: string;
  let residentToken: string;
  let residentId: string;
  const mobile = `+91000009${String(Date.now()).slice(-4)}`;

  beforeAll(async () => {
    app = await createTestApp();
    const loginA = await request(app.getHttpServer())
      .post('/auth/login')
      .set('Host', 'demo-a.localhost')
      .send({ identifier: 'owner@demo-a.example', password: 'Password123!' });
    ownerToken = loginA.body.data.accessToken as string;

    const loginB = await request(app.getHttpServer())
      .post('/auth/login')
      .set('Host', 'demo-b.localhost')
      .send({ identifier: 'owner@demo-b.example', password: 'Password123!' });
    betaToken = loginB.body.data.accessToken as string;

    const inv = await request(app.getHttpServer())
      .post('/residents')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ mobile });
    residentId = inv.body.data.id as string;

    await request(app.getHttpServer())
      .post('/auth/resident/send-otp')
      .set('Host', 'demo-a.localhost')
      .send({ mobile });
    const verify = await request(app.getHttpServer())
      .post('/auth/resident/verify-otp')
      .set('Host', 'demo-a.localhost')
      .send({ mobile, code: '123456' });
    residentToken = verify.body.data.accessToken as string;

    await request(app.getHttpServer())
      .patch('/residents/me/profile')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ fullName: 'KYC Demo Resident' });
    await request(app.getHttpServer())
      .post('/residents/me/emergency-contacts')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ name: 'Guardian', phone: '+910000000055', relationship: 'Parent' });
  });

  afterAll(async () => {
    if (app) await app.close();
  });

  it('rejects KYC start without consent', async () => {
    const res = await request(app.getHttpServer())
      .post('/kyc/me/start')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ accepted: false });
    expect(res.status).toBe(400);
  });

  it('starts KYC with consent and moves lifecycle to KYC_PENDING', async () => {
    const res = await request(app.getHttpServer())
      .post('/kyc/me/start')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ accepted: true, consentVersion: 'kyc-consent-v1' });
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('IN_PROGRESS');
    expect(res.body.data.consentGivenAt).toBeTruthy();
    expect(res.body.data.provider).toBe('stub');
    expect(res.body.data.providerReferenceId).toMatch(/^stub_/);

    const me = await request(app.getHttpServer())
      .get('/residents/me')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentToken}`);
    expect(me.body.data.lifecycleStatus).toBe('KYC_PENDING');
  });

  it('is idempotent when KYC already in progress', async () => {
    const res = await request(app.getHttpServer())
      .post('/kyc/me/start')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ accepted: true });
    expect(res.status).toBe(201);
    expect(res.body.meta?.created).toBe(false);
  });

  it('blocks bed allocation until KYC is verified', async () => {
    const beds = await request(app.getHttpServer())
      .get('/beds/available?limit=1')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`);
    const bedId = beds.body.data[0].id as string;
    const alloc = await request(app.getHttpServer())
      .post(`/residents/${residentId}/allocate-bed`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ bedId });
    expect(alloc.status).toBe(400);
  });

  it('cannot self-set VERIFIED via arbitrary means — only stub simulate/webhook', async () => {
    const staff = await request(app.getHttpServer())
      .post('/kyc/me/simulate')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ outcome: 'VERIFIED' });
    expect(staff.status).toBe(403);
  });

  it('verifies via stub simulate and advances to KYC_VERIFIED', async () => {
    const sim = await request(app.getHttpServer())
      .post('/kyc/me/simulate')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ outcome: 'VERIFIED' });
    expect(sim.status).toBe(200);
    expect(sim.body.data.status).toBe('VERIFIED');
    expect(sim.body.data.verifiedAt).toBeTruthy();

    const me = await request(app.getHttpServer())
      .get('/residents/me')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentToken}`);
    expect(me.body.data.lifecycleStatus).toBe('KYC_VERIFIED');
  });

  it('staff can view resident KYC; other tenant cannot', async () => {
    const ok = await request(app.getHttpServer())
      .get(`/residents/${residentId}/kyc`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(ok.status).toBe(200);
    expect(ok.body.data.latest.status).toBe('VERIFIED');

    const denied = await request(app.getHttpServer())
      .get(`/residents/${residentId}/kyc`)
      .set('Host', 'demo-b.localhost')
      .set('Authorization', `Bearer ${betaToken}`);
    expect(denied.status).toBe(404);
  });

  it('supports failed attempt then retry history', async () => {
    const mobile2 = `+91000008${String(Date.now()).slice(-4)}`;
    await request(app.getHttpServer())
      .post('/residents')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ mobile: mobile2 });
    await request(app.getHttpServer())
      .post('/auth/resident/send-otp')
      .set('Host', 'demo-a.localhost')
      .send({ mobile: mobile2 });
    const v = await request(app.getHttpServer())
      .post('/auth/resident/verify-otp')
      .set('Host', 'demo-a.localhost')
      .send({ mobile: mobile2, code: '123456' });
    const token = v.body.data.accessToken as string;
    await request(app.getHttpServer())
      .patch('/residents/me/profile')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${token}`)
      .send({ fullName: 'Retry Resident' });
    await request(app.getHttpServer())
      .post('/residents/me/emergency-contacts')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'G', phone: '+910000000044', relationship: 'Friend' });

    await request(app.getHttpServer())
      .post('/kyc/me/start')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${token}`)
      .send({ accepted: true });
    await request(app.getHttpServer())
      .post('/kyc/me/simulate')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${token}`)
      .send({ outcome: 'FAILED' });

    const retry = await request(app.getHttpServer())
      .post('/kyc/me/retry')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${token}`)
      .send({ accepted: true });
    expect(retry.status).toBe(201);
    expect(retry.body.data.status).toBe('IN_PROGRESS');

    const status = await request(app.getHttpServer())
      .get('/kyc/me')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${token}`);
    expect(status.body.data.attempts.length).toBeGreaterThanOrEqual(2);
  });
});
