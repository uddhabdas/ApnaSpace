import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './create-app';

describe('property hierarchy', () => {
  let app: INestApplication;
  let ownerToken: string;
  let betaToken: string;
  let propertyId: string;
  let buildingId: string;
  let floorId: string;
  let roomId: string;
  let bedId: string;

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
  });

  afterAll(async () => {
    if (app) await app.close();
  });

  it('lists properties for the current tenant only', async () => {
    const res = await request(app.getHttpServer())
      .get('/properties')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
    propertyId = res.body.data[0].id as string;
  });

  it('creates a property', async () => {
    const res = await request(app.getHttpServer())
      .post('/properties')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Demo Annex',
        slug: 'demo-annex',
        city: 'Hyderabad',
        address: 'Demo street 1',
      });
    expect(res.status).toBe(201);
    expect(res.body.data.slug).toBe('demo-annex');
  });

  it('updates and deactivates a property', async () => {
    const created = await request(app.getHttpServer())
      .post('/properties')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Temp Property', slug: 'temp-property', city: 'Pune' });
    const id = created.body.data.id as string;
    const updated = await request(app.getHttpServer())
      .patch(`/properties/${id}`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ displayName: 'Temp Property Updated' });
    expect(updated.status).toBe(200);
    expect(updated.body.data.displayName).toBe('Temp Property Updated');
    const deactivated = await request(app.getHttpServer())
      .post(`/properties/${id}/deactivate`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(deactivated.status).toBe(200);
    expect(deactivated.body.data.status).toBe('INACTIVE');
  });

  it('creates building, floor, room, bed hierarchy', async () => {
    const building = await request(app.getHttpServer())
      .post(`/properties/${propertyId}/buildings`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Block B', code: 'BLK-B', numberOfFloors: 2 });
    expect(building.status).toBe(201);
    buildingId = building.body.data.id as string;

    const floor = await request(app.getHttpServer())
      .post(`/buildings/${buildingId}/floors`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Ground Floor', number: 0, displayOrder: 0 });
    expect(floor.status).toBe(201);
    floorId = floor.body.data.id as string;

    const room = await request(app.getHttpServer())
      .post(`/floors/${floorId}/rooms`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        number: '101',
        roomKind: 'TRIPLE',
        capacity: 3,
        monthlyRentPaise: 1500000,
        securityDepositPaise: 1500000,
      });
    expect(room.status).toBe(201);
    roomId = room.body.data.id as string;

    const bedA = await request(app.getHttpServer())
      .post(`/rooms/${roomId}/beds`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ label: 'A', bedNumber: 'A' });
    expect(bedA.status).toBe(201);
    bedId = bedA.body.data.id as string;

    await request(app.getHttpServer())
      .post(`/rooms/${roomId}/beds`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ label: 'B' });
    await request(app.getHttpServer())
      .post(`/rooms/${roomId}/beds`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ label: 'C' });
  });

  it('rejects duplicate room and bed labels', async () => {
    const dupRoom = await request(app.getHttpServer())
      .post(`/floors/${floorId}/rooms`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ number: '101', capacity: 2, roomKind: 'DOUBLE' });
    expect(dupRoom.status).toBe(409);

    const dupBed = await request(app.getHttpServer())
      .post(`/rooms/${roomId}/beds`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ label: 'A' });
    expect(dupBed.status).toBe(409);
  });

  it('rejects invalid capacity and exceeding bed capacity', async () => {
    const invalid = await request(app.getHttpServer())
      .post(`/floors/${floorId}/rooms`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ number: '102', capacity: 0, roomKind: 'SINGLE' });
    expect(invalid.status).toBe(400);

    const overflow = await request(app.getHttpServer())
      .post(`/rooms/${roomId}/beds`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ label: 'D' });
    expect(overflow.status).toBe(400);
  });

  it('filters available beds and computes occupancy', async () => {
    const beds = await request(app.getHttpServer())
      .get('/beds')
      .query({ status: 'AVAILABLE', propertyId, limit: 50 })
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(beds.status).toBe(200);
    expect(beds.body.data.every((b: { status: string }) => b.status === 'AVAILABLE')).toBe(true);

    const occ = await request(app.getHttpServer())
      .get('/occupancy')
      .query({ propertyId })
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(occ.status).toBe(200);
    expect(occ.body.data.totalBeds).toBeGreaterThan(0);
    expect(occ.body.data.occupancyPercent).toBeGreaterThanOrEqual(0);
  });

  it('enforces RBAC for residents against property mutations', async () => {
    const otp = await request(app.getHttpServer())
      .post('/auth/resident/send-otp')
      .set('Host', 'demo-a.localhost')
      .send({ mobile: '+910000000013' });
    expect([200, 429]).toContain(otp.status);
    const verify = await request(app.getHttpServer())
      .post('/auth/resident/verify-otp')
      .set('Host', 'demo-a.localhost')
      .send({ mobile: '+910000000013', code: '123456' });
    if (verify.status === 200) {
      const denied = await request(app.getHttpServer())
        .post('/properties')
        .set('Host', 'demo-a.localhost')
        .set('Authorization', `Bearer ${verify.body.data.accessToken}`)
        .send({ name: 'Hacker', slug: 'hacker' });
      expect(denied.status).toBe(403);
    }
  });

  it('never allows Tenant B tokens to read or mutate Tenant A resources', async () => {
    const read = await request(app.getHttpServer())
      .get(`/properties/${propertyId}`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${betaToken}`);
    expect([401, 403]).toContain(read.status);

    const patch = await request(app.getHttpServer())
      .patch(`/rooms/${roomId}`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${betaToken}`)
      .send({ description: 'cross-tenant' });
    expect([401, 403]).toContain(patch.status);

    const bed = await request(app.getHttpServer())
      .get(`/beds/${bedId}`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${betaToken}`);
    expect([401, 403]).toContain(bed.status);

    const onBetaHost = await request(app.getHttpServer())
      .get(`/properties/${propertyId}`)
      .set('Host', 'demo-b.localhost')
      .set('Authorization', `Bearer ${betaToken}`);
    expect(onBetaHost.status).toBe(404);
  });

  it('lists rooms with query filters and bed status counts', async () => {
    const res = await request(app.getHttpServer())
      .get('/rooms')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    const room = res.body.data.find((r: any) => r.id === roomId);
    expect(room).toBeDefined();
    expect(room.number).toBe('101');
    expect(room.beds).toHaveLength(3);
    expect(room.availableBeds).toBe(3);
  });

  it('safely deletes an unallocated room and beds', async () => {
    // Create an unallocated test room
    const create = await request(app.getHttpServer())
      .post(`/floors/${floorId}/rooms`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ number: '999', capacity: 1, roomKind: 'SINGLE' });
    expect(create.status).toBe(201);
    const tempRoomId = create.body.data.id;

    // Delete it
    const del = await request(app.getHttpServer())
      .delete(`/rooms/${tempRoomId}`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(del.status).toBe(200);
    expect(del.body.success).toBe(true);
    expect(del.body.archived).toBe(false);

    // Ensure it no longer exists
    const check = await request(app.getHttpServer())
      .get(`/rooms/${tempRoomId}`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(check.status).toBe(404);
  });
});
