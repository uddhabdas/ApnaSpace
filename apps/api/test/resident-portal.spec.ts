import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './create-app';

describe('Resident Portal Endpoints', () => {
  let app: INestApplication;
  let residentToken: string;

  beforeAll(async () => {
    app = await createTestApp();

    // Authenticate demo resident
    await request(app.getHttpServer())
      .post('/auth/resident/send-otp')
      .set('Host', 'demo-a.localhost')
      .send({ mobile: '+910000000013' });

    const verify = await request(app.getHttpServer())
      .post('/auth/resident/verify-otp')
      .set('Host', 'demo-a.localhost')
      .send({ mobile: '+910000000013', code: '123456' });

    residentToken = verify.body?.data?.accessToken;
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('authenticates resident successfully', () => {
    expect(residentToken).toBeTruthy();
  });

  it('fetches resident profile via GET /residents/me', async () => {
    const res = await request(app.getHttpServer())
      .get('/residents/me')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBeTruthy();
  });

  it('fetches resident stay info via GET /residents/me/stay', async () => {
    const res = await request(app.getHttpServer())
      .get('/residents/me/stay')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentToken}`);

    expect([200, 404]).toContain(res.status);
    if (res.status === 200) {
      expect(res.body.success).toBe(true);
    }
  });

  it('creates and lists maintenance complaints', async () => {
    const createRes = await request(app.getHttpServer())
      .post('/residents/me/complaints')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({
        category: 'Plumbing',
        title: 'Leaking tap in bathroom',
        description: 'Water has been dripping slowly from the main basin tap since morning.',
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.success).toBe(true);
    const complaintId = createRes.body.data.id;
    expect(complaintId).toBeTruthy();

    const listRes = await request(app.getHttpServer())
      .get('/residents/me/complaints')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentToken}`);

    expect(listRes.status).toBe(200);
    expect(listRes.body.success).toBe(true);
    expect(Array.isArray(listRes.body.data)).toBe(true);
    expect(listRes.body.data.some((c: any) => c.id === complaintId)).toBe(true);

    const commentRes = await request(app.getHttpServer())
      .post(`/residents/me/complaints/${complaintId}/comments`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({
        body: 'Plumber visited and inspected the washer.',
      });

    expect(commentRes.status).toBe(201);
    expect(commentRes.body.success).toBe(true);
  });

  it('fetches active notices via GET /residents/me/notices', async () => {
    const res = await request(app.getHttpServer())
      .get('/residents/me/notices')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('enforces authorization: anonymous request is rejected with 401', async () => {
    const res = await request(app.getHttpServer())
      .get('/residents/me/complaints')
      .set('Host', 'demo-a.localhost');

    expect(res.status).toBe(401);
  });
});
