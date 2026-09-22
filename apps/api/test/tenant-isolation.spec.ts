import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './create-app';

describe('tenant isolation', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('never returns Tenant B residents to Tenant A staff', async () => {
    const loginA = await request(app.getHttpServer())
      .post('/auth/login')
      .set('Host', 'demo-a.localhost')
      .send({ identifier: 'owner@demo-a.example', password: 'Password123!' });
    const loginB = await request(app.getHttpServer())
      .post('/auth/login')
      .set('Host', 'demo-b.localhost')
      .send({ identifier: 'owner@demo-b.example', password: 'Password123!' });

    const listB = await request(app.getHttpServer())
      .get('/residents')
      .set('Host', 'demo-b.localhost')
      .set('Authorization', `Bearer ${loginB.body.data.accessToken}`);
    expect(listB.status).toBe(200);
    const tenantBIds = (listB.body.data as { id: string }[]).map((r) => r.id);
    expect(tenantBIds.length).toBeGreaterThan(0);

    const listA = await request(app.getHttpServer())
      .get('/residents')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${loginA.body.data.accessToken}`);
    const tenantAIds = (listA.body.data as { id: string }[]).map((r) => r.id);
    for (const id of tenantBIds) {
      expect(tenantAIds).not.toContain(id);
    }

    const cross = await request(app.getHttpServer())
      .get(`/residents/${tenantBIds[0]}`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${loginA.body.data.accessToken}`);
    expect(cross.status).toBe(404);
  });

  it('does not trust a foreign tenant JWT on another host', async () => {
    const loginB = await request(app.getHttpServer())
      .post('/auth/login')
      .set('Host', 'demo-b.localhost')
      .send({ identifier: 'owner@demo-b.example', password: 'Password123!' });
    const res = await request(app.getHttpServer())
      .get('/residents')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${loginB.body.data.accessToken}`);
    expect([401, 403]).toContain(res.status);
  });
});
