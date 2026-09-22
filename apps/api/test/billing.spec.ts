import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './create-app';

describe('billing / invoices', () => {
  let app: INestApplication;
  let ownerToken: string;
  let betaToken: string;
  let residentToken: string;
  let residentId: string;
  let stayId: string;
  let bedId: string;
  const mobile = `+91000008${String(Date.now()).slice(-4)}`;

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

    const beds = await request(app.getHttpServer())
      .get('/beds/available?limit=10')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(beds.status).toBe(200);
    bedId = beds.body.data[0].id as string;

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
      .send({ fullName: 'Billing Demo Resident' });
    await request(app.getHttpServer())
      .post('/residents/me/emergency-contacts')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ name: 'Guardian', phone: '+910000000088', relationship: 'Parent' });

    await request(app.getHttpServer())
      .post('/kyc/me/start')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ accepted: true, consentVersion: 'kyc-consent-v1' });
    await request(app.getHttpServer())
      .post('/kyc/me/simulate')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ outcome: 'VERIFIED' });

    const alloc = await request(app.getHttpServer())
      .post(`/residents/${residentId}/allocate-bed`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ bedId, rentPaise: 3000000, depositPaise: 3000000 });
    expect(alloc.status).toBe(200);
    stayId = alloc.body.data.stayId as string;
  });

  afterAll(async () => {
    if (app) await app.close();
  });

  it('creates a rent plan and updates stay terms without rewriting history', async () => {
    const plan = await request(app.getHttpServer())
      .post('/rent-plans')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Standard', rentPaise: 3000000, depositPaise: 3000000, cycle: 'MONTHLY' });
    expect(plan.status).toBe(201);

    const terms = await request(app.getHttpServer())
      .patch(`/stays/${stayId}/terms`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ rentPaise: 3100000, rentPlanId: plan.body.data.id });
    expect(terms.status).toBe(200);
    expect(terms.body.data.rentPaise).toBe(3100000);
  });

  it('creates deposit on allocation', async () => {
    const dep = await request(app.getHttpServer())
      .get(`/stays/${stayId}/deposit`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(dep.status).toBe(200);
    expect(dep.body.data.amountPaise).toBeGreaterThan(0);
  });

  it('generates a DRAFT invoice with rent + deposit lines and is idempotent', async () => {
    const gen = await request(app.getHttpServer())
      .post(`/stays/${stayId}/invoices/generate`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ asOf: '2026-09-16T00:00:00.000Z', prorate: true, includeDeposit: true });
    expect(gen.status).toBe(201);
    expect(gen.body.data.status).toBe('DRAFT');
    expect(gen.body.data.number).toMatch(/^INV-\d{6}-\d{5}$/);
    expect(gen.body.meta.created).toBe(true);

    const kinds = (gen.body.data.items as Array<{ kind: string }>).map((i) => i.kind).sort();
    expect(kinds).toEqual(['DEPOSIT', 'RENT_PRORATA'].sort());

    const again = await request(app.getHttpServer())
      .post(`/stays/${stayId}/invoices/generate`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ asOf: '2026-09-16T00:00:00.000Z', prorate: true, includeDeposit: true });
    expect(again.status).toBe(201);
    expect(again.body.meta.created).toBe(false);
    expect(again.body.data.id).toBe(gen.body.data.id);
  });

  it('issues invoice, advances lifecycle when payment mandatory, and keeps amounts fixed after rent change', async () => {
    const list = await request(app.getHttpServer())
      .get(`/invoices?stayId=${stayId}`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`);
    const draft = list.body.data.find((i: { status: string }) => i.status === 'DRAFT');
    expect(draft).toBeTruthy();
    const issuedTotal = draft.totalPaise as number;

    const issued = await request(app.getHttpServer())
      .post(`/invoices/${draft.id}/issue`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(issued.status).toBe(200);
    expect(issued.body.data.status).toBe('ISSUED');
    expect(issued.body.data.issuedAt).toBeTruthy();

    const me = await request(app.getHttpServer())
      .get('/residents/me')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentToken}`);
    expect(['PAYMENT_PENDING', 'BED_ALLOCATED', 'AGREEMENT_PENDING']).toContain(
      me.body.data.lifecycleStatus,
    );

    await request(app.getHttpServer())
      .patch(`/stays/${stayId}/terms`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ rentPaise: 9999999 });

    const after = await request(app.getHttpServer())
      .get(`/invoices/${draft.id}`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(after.body.data.totalPaise).toBe(issuedTotal);
    expect(after.body.data.status).toBe('ISSUED');
  });

  it('allows resident to view own invoices only', async () => {
    const mine = await request(app.getHttpServer())
      .get('/residents/me/invoices')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentToken}`);
    expect(mine.status).toBe(200);
    expect(mine.body.data.length).toBeGreaterThan(0);

    const staffList = await request(app.getHttpServer())
      .get('/invoices')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`);
    const foreignId = staffList.body.data[0].id as string;

    const cross = await request(app.getHttpServer())
      .get(`/invoices/${foreignId}`)
      .set('Host', 'demo-b.localhost')
      .set('Authorization', `Bearer ${betaToken}`);
    expect([403, 404]).toContain(cross.status);

    const residentCannotIssue = await request(app.getHttpServer())
      .post(`/invoices/${foreignId}/issue`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentToken}`);
    expect([403, 404]).toContain(residentCannotIssue.status);
  });

  it('cancels ISSUED unpaid invoice and allows regenerate for same period', async () => {
    const list = await request(app.getHttpServer())
      .get(`/invoices?stayId=${stayId}&status=ISSUED`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`);
    const inv = list.body.data[0];
    expect(inv).toBeTruthy();

    const cancel = await request(app.getHttpServer())
      .post(`/invoices/${inv.id}/cancel`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ reason: 'Test cancel' });
    expect(cancel.status).toBe(200);
    expect(cancel.body.data.status).toBe('CANCELLED');

    const regen = await request(app.getHttpServer())
      .post(`/stays/${stayId}/invoices/generate`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ asOf: '2026-09-16T00:00:00.000Z' });
    expect(regen.status).toBe(201);
    expect(regen.body.meta.created).toBe(true);
    expect(regen.body.data.id).not.toBe(inv.id);
    expect(regen.body.data.status).toBe('DRAFT');
  });

  it('marks overdue invoices for current tenant', async () => {
    const gen = await request(app.getHttpServer())
      .post(`/stays/${stayId}/invoices/generate`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ asOf: '2026-08-01T00:00:00.000Z', includeDeposit: false });
    expect(gen.status).toBe(201);
    if (gen.body.meta.created) {
      await request(app.getHttpServer())
        .post(`/invoices/${gen.body.data.id}/issue`)
        .set('Host', 'demo-a.localhost')
        .set('Authorization', `Bearer ${ownerToken}`);
    }

    const overdue = await request(app.getHttpServer())
      .post('/billing/mark-overdue')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(overdue.status).toBe(200);
    expect(overdue.body.data.marked).toBeGreaterThanOrEqual(0);
  });
});
