import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './create-app';

describe('resident onboarding + allocation', () => {
  let app: INestApplication;
  let ownerToken: string;
  let betaToken: string;
  let managerToken: string;
  let invitedMobile: string;
  let residentId: string;
  let residentToken: string;
  let availableBedId: string;
  let availableBedId2: string;
  let betaBedId: string;

  beforeAll(async () => {
    app = await createTestApp();
    invitedMobile = `+91000000${String(Date.now()).slice(-4)}`;

    const loginA = await request(app.getHttpServer())
      .post('/auth/login')
      .set('Host', 'demo-a.localhost')
      .send({ identifier: 'owner@demo-a.example', password: 'Password123!' });
    ownerToken = loginA.body.data.accessToken as string;

    const loginMgr = await request(app.getHttpServer())
      .post('/auth/login')
      .set('Host', 'demo-a.localhost')
      .send({ identifier: 'manager@demo-a.example', password: 'Password123!' });
    managerToken = loginMgr.body.data.accessToken as string;

    const loginB = await request(app.getHttpServer())
      .post('/auth/login')
      .set('Host', 'demo-b.localhost')
      .send({ identifier: 'owner@demo-b.example', password: 'Password123!' });
    betaToken = loginB.body.data.accessToken as string;

    const bedsA = await request(app.getHttpServer())
      .get('/beds/available?limit=10')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(bedsA.status).toBe(200);
    availableBedId = bedsA.body.data[0].id as string;
    availableBedId2 = bedsA.body.data[1].id as string;

    const bedsB = await request(app.getHttpServer())
      .get('/beds/available?limit=5')
      .set('Host', 'demo-b.localhost')
      .set('Authorization', `Bearer ${betaToken}`);
    betaBedId = bedsB.body.data[0].id as string;
  });

  afterAll(async () => {
    if (app) await app.close();
  });

  it('invites a resident and is idempotent on duplicate', async () => {
    const created = await request(app.getHttpServer())
      .post('/residents')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ mobile: invitedMobile, expectedCheckIn: '2026-11-01' });
    expect(created.status).toBe(201);
    expect(created.body.data.lifecycleStatus).toBe('INVITED');
    residentId = created.body.data.id as string;

    const dup = await request(app.getHttpServer())
      .post('/residents')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ mobile: invitedMobile });
    expect(dup.status).toBe(201);
    expect(dup.body.data.id).toBe(residentId);
    expect(dup.body.meta?.created).toBe(false);
  });

  it('lists residents with pagination for current tenant only', async () => {
    const res = await request(app.getHttpServer())
      .get('/residents?limit=20&lifecycleStatus=INVITED')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.meta).toBeDefined();
    expect(res.body.data.some((r: { id: string }) => r.id === residentId)).toBe(true);
  });

  it('blocks resident role from inviting', async () => {
    // use seed invited OTP path to get a resident token later; for now staff check
    const staffDenied = await request(app.getHttpServer())
      .post('/residents')
      .set('Host', 'demo-a.localhost')
      .send({ mobile: '+910000009999' });
    expect(staffDenied.status).toBe(401);
  });

  it('verifies OTP, links user, and creates membership', async () => {
    await request(app.getHttpServer())
      .post('/auth/resident/send-otp')
      .set('Host', 'demo-a.localhost')
      .send({ mobile: invitedMobile });
    const verify = await request(app.getHttpServer())
      .post('/auth/resident/verify-otp')
      .set('Host', 'demo-a.localhost')
      .send({ mobile: invitedMobile, code: '123456' });
    expect(verify.status).toBe(200);
    expect(verify.body.data.role).toBe('RESIDENT');
    residentToken = verify.body.data.accessToken as string;

    const me = await request(app.getHttpServer())
      .get('/residents/me')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentToken}`);
    expect(me.status).toBe(200);
    expect(['OTP_VERIFIED', 'PROFILE_PENDING']).toContain(me.body.data.lifecycleStatus);
  });

  it('updates own profile and emergency contacts', async () => {
    const profile = await request(app.getHttpServer())
      .patch('/residents/me/profile')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ fullName: 'Demo Onboard Resident', gender: 'MALE', email: 'onboard@demo.example' });
    expect(profile.status).toBe(200);
    expect(profile.body.data.profile.fullName).toBe('Demo Onboard Resident');

    const ec = await request(app.getHttpServer())
      .post('/residents/me/emergency-contacts')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ name: 'Demo Guardian', phone: '+910000000088', relationship: 'Parent' });
    expect(ec.status).toBe(201);
    const contactId = ec.body.data.id as string;

    const list = await request(app.getHttpServer())
      .get('/residents/me/emergency-contacts')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentToken}`);
    expect(list.body.data.length).toBeGreaterThan(0);

    const patched = await request(app.getHttpServer())
      .patch(`/residents/me/emergency-contacts/${contactId}`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ relationship: 'Mother' });
    expect(patched.status).toBe(200);
    expect(patched.body.data.relationship).toBe('Mother');
  });

  it('resident cannot invite or allocate', async () => {
    const invite = await request(app.getHttpServer())
      .post('/residents')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ mobile: '+910000009998' });
    expect(invite.status).toBe(403);

    const allocate = await request(app.getHttpServer())
      .post(`/residents/${residentId}/allocate-bed`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ bedId: availableBedId });
    expect(allocate.status).toBe(403);
  });

  it('tenant isolation for resident reads and allocation', async () => {
    const crossList = await request(app.getHttpServer())
      .get('/residents')
      .set('Host', 'demo-b.localhost')
      .set('Authorization', `Bearer ${betaToken}`);
    expect(crossList.status).toBe(200);
    expect(crossList.body.data.some((r: { id: string }) => r.id === residentId)).toBe(false);

    const crossGet = await request(app.getHttpServer())
      .get(`/residents/${residentId}`)
      .set('Host', 'demo-b.localhost')
      .set('Authorization', `Bearer ${betaToken}`);
    expect(crossGet.status).toBe(404);

    const crossAlloc = await request(app.getHttpServer())
      .post(`/residents/${residentId}/allocate-bed`)
      .set('Host', 'demo-b.localhost')
      .set('Authorization', `Bearer ${betaToken}`)
      .send({ bedId: betaBedId });
    expect([404, 400, 409]).toContain(crossAlloc.status);

    const foreignBed = await request(app.getHttpServer())
      .post(`/residents/${residentId}/allocate-bed`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ bedId: betaBedId });
    expect([404, 400, 409]).toContain(foreignBed.status);
  });

  it('allocates an available bed atomically and updates lifecycle', async () => {
    await request(app.getHttpServer())
      .get('/residents/me')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentToken}`);

    const startKyc = await request(app.getHttpServer())
      .post('/kyc/me/start')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ accepted: true, consentVersion: 'kyc-consent-v1' });
    expect(startKyc.status).toBe(201);

    const sim = await request(app.getHttpServer())
      .post('/kyc/me/simulate')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({ outcome: 'VERIFIED' });
    expect(sim.status).toBe(200);
    expect(sim.body.data.status).toBe('VERIFIED');

    const res = await request(app.getHttpServer())
      .post(`/residents/${residentId}/allocate-bed`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${managerToken}`)
      .send({ bedId: availableBedId });
    expect(res.status).toBe(200);
    expect(res.body.data.lifecycleStatus).toBe('BED_ALLOCATED');

    const stay = await request(app.getHttpServer())
      .get(`/residents/${residentId}/stay`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(stay.status).toBe(200);
    expect(stay.body.data.status).toBe('ONBOARDING');
    expect(stay.body.data.bedId).toBe(availableBedId);

    const allocation = await request(app.getHttpServer())
      .get(`/residents/${residentId}/allocation`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(allocation.status).toBe(200);
    expect(allocation.body.data.bedId).toBe(availableBedId);
    expect(allocation.body.data.endsAt).toBeNull();

    const bed = await request(app.getHttpServer())
      .get(`/beds/${availableBedId}`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(bed.body.data.status).toBe('OCCUPIED');
  });

  it('cannot allocate occupied bed or allocate twice', async () => {
    const again = await request(app.getHttpServer())
      .post(`/residents/${residentId}/allocate-bed`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ bedId: availableBedId2 });
    expect([400, 409]).toContain(again.status);

    // invite second resident and try occupied bed
    const mobile2 = `+91000001${String(Date.now()).slice(-4)}`;
    const invite2 = await request(app.getHttpServer())
      .post('/residents')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ mobile: mobile2 });
    const id2 = invite2.body.data.id as string;
    await request(app.getHttpServer())
      .post('/auth/resident/send-otp')
      .set('Host', 'demo-a.localhost')
      .send({ mobile: mobile2 });
    const v2 = await request(app.getHttpServer())
      .post('/auth/resident/verify-otp')
      .set('Host', 'demo-a.localhost')
      .send({ mobile: mobile2, code: '123456' });
    const token2 = v2.body.data.accessToken as string;
    await request(app.getHttpServer())
      .patch('/residents/me/profile')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${token2}`)
      .send({ fullName: 'Second Resident' });
    await request(app.getHttpServer())
      .post('/residents/me/emergency-contacts')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${token2}`)
      .send({ name: 'G2', phone: '+910000000077', relationship: 'Sibling' });

    await request(app.getHttpServer())
      .post('/kyc/me/start')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${token2}`)
      .send({ accepted: true });
    await request(app.getHttpServer())
      .post('/kyc/me/simulate')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${token2}`)
      .send({ outcome: 'VERIFIED' });

    const occupied = await request(app.getHttpServer())
      .post(`/residents/${id2}/allocate-bed`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ bedId: availableBedId });
    expect(occupied.status).toBe(409);
  });

  it('rejects concurrent allocation of the same bed', async () => {
    const mobile3 = `+91000002${String(Date.now()).slice(-4)}`;
    const mobile4 = `+91000003${String(Date.now()).slice(-4)}`;

    async function onboard(mobile: string) {
      const inv = await request(app.getHttpServer())
        .post('/residents')
        .set('Host', 'demo-a.localhost')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ mobile });
      const id = inv.body.data.id as string;
      await request(app.getHttpServer())
        .post('/auth/resident/send-otp')
        .set('Host', 'demo-a.localhost')
        .send({ mobile });
      const v = await request(app.getHttpServer())
        .post('/auth/resident/verify-otp')
        .set('Host', 'demo-a.localhost')
        .send({ mobile, code: '123456' });
      const token = v.body.data.accessToken as string;
      await request(app.getHttpServer())
        .patch('/residents/me/profile')
        .set('Host', 'demo-a.localhost')
        .set('Authorization', `Bearer ${token}`)
        .send({ fullName: `Concurrent ${mobile.slice(-4)}` });
      await request(app.getHttpServer())
        .post('/residents/me/emergency-contacts')
        .set('Host', 'demo-a.localhost')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'G', phone: '+910000000066', relationship: 'Friend' });
      await request(app.getHttpServer())
        .post('/kyc/me/start')
        .set('Host', 'demo-a.localhost')
        .set('Authorization', `Bearer ${token}`)
        .send({ accepted: true });
      await request(app.getHttpServer())
        .post('/kyc/me/simulate')
        .set('Host', 'demo-a.localhost')
        .set('Authorization', `Bearer ${token}`)
        .send({ outcome: 'VERIFIED' });
      return id;
    }

    const idA = await onboard(mobile3);
    const idB = await onboard(mobile4);

    const [r1, r2] = await Promise.all([
      request(app.getHttpServer())
        .post(`/residents/${idA}/allocate-bed`)
        .set('Host', 'demo-a.localhost')
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ bedId: availableBedId2 }),
      request(app.getHttpServer())
        .post(`/residents/${idB}/allocate-bed`)
        .set('Host', 'demo-a.localhost')
        .set('Authorization', `Bearer ${managerToken}`)
        .send({ bedId: availableBedId2 }),
    ]);

    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual([200, 409]);

    const winners = [r1, r2].filter((r) => r.status === 200);
    expect(winners).toHaveLength(1);

    const bed = await request(app.getHttpServer())
      .get(`/beds/${availableBedId2}`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(bed.body.data.status).toBe('OCCUPIED');

    const allocA = await request(app.getHttpServer())
      .get(`/residents/${idA}/allocation`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`);
    const allocB = await request(app.getHttpServer())
      .get(`/residents/${idB}/allocation`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`);
    const activeCount = [allocA, allocB].filter((r) => r.status === 200).length;
    expect(activeCount).toBe(1);
  });

  it('cannot mark bed OCCUPIED via property CRUD', async () => {
    const beds = await request(app.getHttpServer())
      .get('/beds/available?limit=1')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`);
    if (beds.body.data.length === 0) return;
    const id = beds.body.data[0].id as string;
    const patch = await request(app.getHttpServer())
      .patch(`/beds/${id}`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'OCCUPIED' });
    expect(patch.status).toBe(400);
  });
});
