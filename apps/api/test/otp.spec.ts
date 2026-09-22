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
});
