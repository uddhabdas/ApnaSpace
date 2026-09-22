import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './create-app';

describe('tenant domain resolution', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('does not resolve an unknown Host as a tenant', async () => {
    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .set('Host', 'evil.example')
      .send({ identifier: 'owner@demo-a.example', password: 'Password123!' });
    expect(res.status).toBe(401);
  });

  it('returns current tenant branding for a verified host', async () => {
    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .set('Host', 'demo-a.localhost')
      .send({ identifier: 'owner@demo-a.example', password: 'Password123!' });
    const current = await request(app.getHttpServer())
      .get('/tenants/current')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${login.body.data.accessToken}`);
    expect(current.status).toBe(200);
    expect(current.body.data.slug).toBe('demo-pg-alpha');
  });
});
