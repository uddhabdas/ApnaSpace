import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './create-app';

describe('Platform cities catalog', () => {
  let app: INestApplication;
  let adminToken: string;
  let ownerToken: string;

  beforeAll(async () => {
    app = await createTestApp();
    const admin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ identifier: 'admin@apnaspace.example', password: 'Password123!' });
    adminToken = admin.body.data.accessToken;

    const owner = await request(app.getHttpServer())
      .post('/auth/login')
      .set('Host', 'demo-a.localhost')
      .send({ identifier: 'owner@demo-a.example', password: 'Password123!' });
    ownerToken = owner.body.data.accessToken;
  });

  afterAll(async () => {
    if (app) await app.close();
  });

  it('lists public active cities', async () => {
    const res = await request(app.getHttpServer()).get('/public/cities');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
    expect(res.body.data.some((c: { name: string }) => c.name === 'Bengaluru')).toBe(true);
  });

  it('rejects property create with unknown city', async () => {
    const res = await request(app.getHttpServer())
      .post('/properties')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Bad City Branch',
        slug: `bad-city-${Date.now()}`,
        city: 'NotARealCityXYZ',
        address: 'Test',
      });
    expect(res.status).toBe(400);
  });

  it('allows super admin to add a city', async () => {
    const name = `Testville ${Date.now()}`;
    const created = await request(app.getHttpServer())
      .post('/platform/cities')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name, state: 'Test State' });
    expect([200, 201]).toContain(created.status);
    expect(created.body.success).toBe(true);
  });
});