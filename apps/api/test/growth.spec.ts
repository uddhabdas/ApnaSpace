import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './create-app';

describe('P2 growth', () => {
  let app: INestApplication;
  let ownerToken: string;
  beforeAll(async () => {
    app = await createTestApp();
    const ownerLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .set('Host', 'demo-a.localhost')
      .send({ identifier: 'owner@demo-a.example', password: 'Password123!' });
    ownerToken = ownerLogin.body.data.accessToken;
  });

  afterAll(async () => {
    if (app) await app.close();
  });

  it('creates public lead by PG slug', async () => {
    const slugRes = await request(app.getHttpServer()).get('/public/pgs?limit=1');
    expect(slugRes.status).toBe(200);
    const slug = slugRes.body.data?.[0]?.slug ?? slugRes.body.items?.[0]?.slug;
    if (!slug) return;

    const res = await request(app.getHttpServer())
      .post(`/public/pgs/${slug}/leads`)
      .send({ name: 'Lead Tester', phone: '9876543210', message: 'Need a bed' });
    expect([200, 201]).toContain(res.status);
    expect(res.body.success).toBe(true);
    expect(res.body.data.leadId).toBeTruthy();
  });

  it('lists leads for owner and exports CSV headers', async () => {
    const leads = await request(app.getHttpServer())
      .get('/leads')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(leads.status).toBe(200);
    expect(Array.isArray(leads.body.data)).toBe(true);

    const from = new Date(Date.now() - 365 * 24 * 3600 * 1000).toISOString();
    const to = new Date().toISOString();
    const csv = await request(app.getHttpServer())
      .get(`/exports/gst-invoices.csv?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(csv.status).toBe(200);
    expect(csv.text).toContain('InvoiceNumber');
  });

  it('creates community post and lists for resident', async () => {
    const created = await request(app.getHttpServer())
      .post('/community/posts')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ kind: 'ANNOUNCEMENT', title: 'Pool party', body: 'Saturday 6 PM terrace' });
    expect([200, 201]).toContain(created.status);

    const list = await request(app.getHttpServer())
      .get('/community/posts')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(list.status).toBe(200);
    expect(list.body.data.some((p: { title: string }) => p.title === 'Pool party')).toBe(true);
  });
});