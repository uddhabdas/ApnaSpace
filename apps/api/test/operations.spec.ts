import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './create-app';

describe('P1 operations', () => {
  let app: INestApplication;
  let ownerToken: string;

  beforeAll(async () => {
    app = await createTestApp();
    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .set('Host', 'demo-a.localhost')
      .send({ identifier: 'owner@demo-a.example', password: 'Password123!' });
    ownerToken = login.body.data.accessToken;
  });

  afterAll(async () => {
    if (app) await app.close();
  });

  it('creates visitor with QR pass', async () => {
    const res = await request(app.getHttpServer())
      .post('/visitors')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Test Guest',
        phone: '+919999999001',
        purpose: 'Interview',
        visitedAt: new Date().toISOString(),
      });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.qrToken).toBeTruthy();
    expect(res.body.data.qrPassUrl).toContain(res.body.data.qrToken);

    const pub = await request(app.getHttpServer()).get(
      `/public/visitor-pass/${res.body.data.qrToken}`,
    );
    expect(pub.status).toBe(200);
    expect(pub.body.data.name).toBe('Test Guest');
  });

  it('lists staff memberships', async () => {
    const res = await request(app.getHttpServer())
      .get('/staff')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});