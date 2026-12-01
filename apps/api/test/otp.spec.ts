import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './create-app';

describe('resident OTP', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('does not send OTP for an unknown mobile on the tenant', async () => {
    const res = await request(app.getHttpServer())
      .post('/auth/resident/send-otp')
      .set('Host', 'demo-a.localhost')
      .send({ mobile: '+919999999999' });
    expect(res.status).toBe(401);
  });

  it('sends and verifies OTP for an invited Demo A mobile (dev bypass)', async () => {
    const send = await request(app.getHttpServer())
      .post('/auth/resident/send-otp')
      .set('Host', 'demo-a.localhost')
      .send({ mobile: '+910000000013' });
    expect(send.status).toBe(200);

    const verify = await request(app.getHttpServer())
      .post('/auth/resident/verify-otp')
      .set('Host', 'demo-a.localhost')
      .send({ mobile: '+910000000013', code: '123456' });
    expect(verify.status).toBe(200);
    expect(verify.body.data.role).toBe('RESIDENT');
    expect(verify.body.data.accessToken).toBeTruthy();
  });

  it('rejects an invalid OTP', async () => {
    await request(app.getHttpServer())
      .post('/auth/resident/send-otp')
      .set('Host', 'demo-a.localhost')
      .send({ mobile: '+910000000012' });
    const verify = await request(app.getHttpServer())
      .post('/auth/resident/verify-otp')
      .set('Host', 'demo-a.localhost')
      .send({ mobile: '+910000000012', code: '000000' });
    expect(verify.status).toBe(401);
  });

  it('allows resident OTP send and verify without tenant Host header (e.g. from web app)', async () => {
    const send = await request(app.getHttpServer())
      .post('/auth/resident/send-otp')
      .send({ mobile: '+910000000022' });
    expect(send.status).toBe(200);

    const verify = await request(app.getHttpServer())
      .post('/auth/resident/verify-otp')
      .send({ mobile: '+910000000022', otp: '123456' });
    expect(verify.status).toBe(200);
    expect(verify.body.data.role).toBe('RESIDENT');
    expect(verify.body.data.accessToken).toBeTruthy();
  });

  it('authenticates resident with email and password via /auth/login', async () => {
    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        identifier: 'resident1@demo-pg-alpha.example',
        password: 'Password123!',
      });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.role).toBe('RESIDENT');
    expect(res.body.data.accessToken).toBeTruthy();
  });
});
