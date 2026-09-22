import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './create-app';

describe('authentication', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('rejects unknown staff credentials', async () => {
    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .set('Host', 'demo-a.localhost')
      .send({ identifier: 'nobody@asgrand.example', password: 'Password123!' });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('logs in Demo A owner when host resolves the tenant', async () => {
    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .set('Host', 'demo-a.localhost')
      .send({ identifier: 'owner@demo-a.example', password: 'Password123!' });
    expect(res.status).toBe(200);
    expect(res.body.data.role).toBe('PG_OWNER');
    expect(res.body.data.accessToken).toBeTruthy();
  });

  it('does not allow Tenant B owner to become staff on Demo A host', async () => {
    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .set('Host', 'demo-a.localhost')
      .send({ identifier: 'owner@demo-b.example', password: 'Password123!' });
    expect(res.status).toBe(403);
  });

  it('rotates refresh tokens', async () => {
    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .set('Host', 'demo-a.localhost')
      .send({ identifier: 'manager@demo-a.example', password: 'Password123!' });
    const refresh = await request(app.getHttpServer())
      .post('/auth/refresh')
      .set('Host', 'demo-a.localhost')
      .send({ refreshToken: login.body.data.refreshToken });
    expect(refresh.status).toBe(200);
    expect(refresh.body.data.accessToken).toBeTruthy();
  });
});
