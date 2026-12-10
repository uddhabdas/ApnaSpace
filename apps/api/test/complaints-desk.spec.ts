import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './create-app';

describe('Complaints desk (owner/manager)', () => {
  let app: INestApplication;
  let ownerToken: string;
  let residentToken: string;
  let complaintId: string;

  beforeAll(async () => {
    app = await createTestApp();

    const ownerLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .set('Host', 'demo-a.localhost')
      .send({ identifier: 'owner@demo-a.example', password: 'Password123!' });
    ownerToken = ownerLogin.body?.data?.accessToken;

    await request(app.getHttpServer())
      .post('/auth/resident/send-otp')
      .set('Host', 'demo-a.localhost')
      .send({ mobile: '+910000000013' });

    const verify = await request(app.getHttpServer())
      .post('/auth/resident/verify-otp')
      .set('Host', 'demo-a.localhost')
      .send({ mobile: '+910000000013', code: '123456' });
    residentToken = verify.body?.data?.accessToken;

    const createRes = await request(app.getHttpServer())
      .post('/residents/me/complaints')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${residentToken}`)
      .send({
        category: 'Electrical',
        title: 'Desk triage test ticket',
        description: 'Power socket in room 402 is sparking intermittently.',
      });
    complaintId = createRes.body?.data?.id;
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('lists complaints for staff via GET /complaints', async () => {
    const res = await request(app.getHttpServer())
      .get('/complaints')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.some((c: { id: string }) => c.id === complaintId)).toBe(true);
  });

  it('updates status and assignee via PATCH /complaints/:id', async () => {
    const assignees = await request(app.getHttpServer())
      .get('/complaints/assignees')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(assignees.status).toBe(200);
    const assigneeId = assignees.body.data[0]?.userId;
    expect(assigneeId).toBeTruthy();

    const res = await request(app.getHttpServer())
      .patch(`/complaints/${complaintId}`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ assigneeId, status: 'IN_PROGRESS' });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('IN_PROGRESS');
    expect(res.body.data.assignee?.id).toBe(assigneeId);
  });

  it('allows staff to post comments on PATCH /complaints/:id/comments', async () => {
    const res = await request(app.getHttpServer())
      .post(`/complaints/${complaintId}/comments`)
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ body: 'Electrician dispatched; ETA 2 hours.' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
  });
});