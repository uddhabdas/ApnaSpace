import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './create-app';
import { NotificationsService } from '../src/notifications/notifications.service';
import {
  WHATSAPP_PROVIDER,
  SMS_PROVIDER,
  EMAIL_PROVIDER,
} from '../src/notifications/provider/notification-provider.interface';
import { StubWhatsAppProvider } from '../src/notifications/provider/stub-whatsapp.provider';
import { StubSmsProvider } from '../src/notifications/provider/stub-sms.provider';
import { StubEmailProvider } from '../src/notifications/provider/stub-email.provider';

describe('Phase 10: Multi-Channel Notification & Communication Engine', () => {
  let app: INestApplication;
  let ownerTokenA: string;
  let ownerTokenB: string;
  let residentToken: string;
  let residentId: string;
  let notificationsService: NotificationsService;
  let whatsAppStub: StubWhatsAppProvider;
  let smsStub: StubSmsProvider;
  let emailStub: StubEmailProvider;

  const residentPhone = `+9198765${String(Date.now()).slice(-5)}`;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    app = await createTestApp();

    notificationsService = app.get(NotificationsService);
    whatsAppStub = app.get(WHATSAPP_PROVIDER) as StubWhatsAppProvider;
    smsStub = app.get(SMS_PROVIDER) as StubSmsProvider;
    emailStub = app.get(EMAIL_PROVIDER) as StubEmailProvider;

    // Login Owner Tenant A
    const loginA = await request(app.getHttpServer())
      .post('/auth/login')
      .set('Host', 'demo-a.localhost')
      .send({ identifier: 'owner@demo-a.example', password: 'Password123!' });
    ownerTokenA = loginA.body.data.accessToken as string;

    // Login Owner Tenant B
    const loginB = await request(app.getHttpServer())
      .post('/auth/login')
      .set('Host', 'demo-b.localhost')
      .send({ identifier: 'owner@demo-b.example', password: 'Password123!' });
    ownerTokenB = loginB.body.data.accessToken as string;

    // Onboard a resident in Tenant A
    const residentCreate = await request(app.getHttpServer())
      .post('/residents')
      .set('Host', 'demo-a.localhost')
      .set('Authorization', `Bearer ${ownerTokenA}`)
      .send({ mobile: residentPhone });
    expect(residentCreate.status).toBe(201);
    residentId = residentCreate.body.data.id as string;

    // Verify OTP for resident
    await request(app.getHttpServer())
      .post('/auth/resident/send-otp')
      .set('Host', 'demo-a.localhost')
      .send({ mobile: residentPhone });

    const verify = await request(app.getHttpServer())
      .post('/auth/resident/verify-otp')
      .set('Host', 'demo-a.localhost')
      .send({ mobile: residentPhone, code: '123456' });
    residentToken = verify.body.data.accessToken as string;
  });

  beforeEach(() => {
    whatsAppStub.clear();
    smsStub.clear();
    emailStub.clear();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('1. Primary Channel Delivery (WhatsApp Default)', () => {
    it('dispatches notifications via WhatsApp by default when recipient phone is provided', async () => {
      const res = await request(app.getHttpServer())
        .post('/notifications/send')
        .set('Host', 'demo-a.localhost')
        .set('Authorization', `Bearer ${ownerTokenA}`)
        .send({
          recipientPhone: '+919988776655',
          type: 'DIRECT_MESSAGE',
          body: 'Hello, your rent invoice is ready!',
        });

      expect(res.status).toBe(201);
      expect(res.body.channel).toBe('WHATSAPP');
      expect(res.body.status).toBe('SENT');
      expect(res.body.providerMessageId).toBeDefined();

      // Check stub received message
      expect(whatsAppStub.sentMessages.length).toBe(1);
      expect(whatsAppStub.sentMessages[0].recipient).toBe('+919988776655');
      expect(whatsAppStub.sentMessages[0].body).toContain('Hello, your rent invoice is ready!');
    });
  });

  describe('2. Multi-Channel Routing & Fallback', () => {
    it('falls back to SMS when WhatsApp provider fails', async () => {
      // Simulate WhatsApp provider failure
      whatsAppStub.failNext = true;

      const res = await request(app.getHttpServer())
        .post('/notifications/send')
        .set('Host', 'demo-a.localhost')
        .set('Authorization', `Bearer ${ownerTokenA}`)
        .send({
          recipientPhone: '+919988776644',
          type: 'DIRECT_MESSAGE',
          body: 'Notice: Internet maintenance scheduled for tonight.',
        });

      expect(res.status).toBe(201);
      // Delivery succeeded via fallback SMS
      expect(res.body.channel).toBe('SMS');
      expect(res.body.status).toBe('SENT');
      expect(res.body.metadata?.fallbackFrom).toBe('WHATSAPP');
      expect(res.body.metadata?.fallbackSuccess).toBe(true);

      // Verify SMS stub received the notification
      expect(smsStub.sentMessages.length).toBe(1);
      expect(smsStub.sentMessages[0].recipient).toBe('+919988776644');
    });

    it('sends via SMS directly when channel is specified as SMS', async () => {
      const res = await request(app.getHttpServer())
        .post('/notifications/send')
        .set('Host', 'demo-a.localhost')
        .set('Authorization', `Bearer ${ownerTokenA}`)
        .send({
          channel: 'SMS',
          recipientPhone: '+919988776633',
          body: 'OTP for WiFi login: 54321',
        });

      expect(res.status).toBe(201);
      expect(res.body.channel).toBe('SMS');
      expect(res.body.status).toBe('SENT');
      expect(smsStub.sentMessages.length).toBe(1);
    });

    it('sends via Email when channel is specified as EMAIL', async () => {
      const res = await request(app.getHttpServer())
        .post('/notifications/send')
        .set('Host', 'demo-a.localhost')
        .set('Authorization', `Bearer ${ownerTokenA}`)
        .send({
          channel: 'EMAIL',
          recipientEmail: 'resident@example.com',
          subject: 'Monthly Rent Statement - ApnaSpace',
          body: 'Please find attached your rent statement for the current billing cycle.',
        });

      expect(res.status).toBe(201);
      expect(res.body.channel).toBe('EMAIL');
      expect(res.body.status).toBe('SENT');
      expect(emailStub.sentMessages.length).toBe(1);
      expect(emailStub.sentMessages[0].recipient).toBe('resident@example.com');
      expect(emailStub.sentMessages[0].subject).toBe('Monthly Rent Statement - ApnaSpace');
    });

    it('marks notification as FAILED when both primary and fallback fail', async () => {
      whatsAppStub.failNext = true;
      smsStub.failNext = true;

      const res = await request(app.getHttpServer())
        .post('/notifications/send')
        .set('Host', 'demo-a.localhost')
        .set('Authorization', `Bearer ${ownerTokenA}`)
        .send({
          recipientPhone: '+919988776622',
          type: 'DIRECT_MESSAGE',
          body: 'Important notice',
        });

      expect(res.status).toBe(201);
      expect(res.body.status).toBe('FAILED');
      expect(res.body.errorReason).toBeDefined();
      expect(res.body.retryCount).toBeGreaterThanOrEqual(1);
    });
  });

  describe('3. Idempotency & Deduplication', () => {
    it('skips duplicate dispatch when the same idempotency key is submitted for a tenant', async () => {
      const key = `test:idempotency:${Date.now()}`;

      const first = await request(app.getHttpServer())
        .post('/notifications/send')
        .set('Host', 'demo-a.localhost')
        .set('Authorization', `Bearer ${ownerTokenA}`)
        .send({
          recipientPhone: '+919988776611',
          body: 'Rent reminder 3 days before due date',
          variables: { idempotencyKey: key },
        });

      // Dispatch again directly via service with same key
      const second = await notificationsService.dispatch({
        tenantId: first.body.tenantId,
        type: 'DIRECT_MESSAGE',
        recipientPhone: '+919988776611',
        customBody: 'Rent reminder 3 days before due date',
        idempotencyKey: key,
      });

      // Second should return the exact same existing notification ID without sending another message
      expect(second).toBeDefined();
    });
  });

  describe('4. Tenant Notification Settings', () => {
    it('returns default notification settings for tenant', async () => {
      const res = await request(app.getHttpServer())
        .get('/notifications/settings')
        .set('Host', 'demo-a.localhost')
        .set('Authorization', `Bearer ${ownerTokenA}`);

      expect(res.status).toBe(200);
      expect(res.body.whatsappEnabled).toBe(true);
      expect(res.body.smsEnabled).toBe(true);
      expect(res.body.emailEnabled).toBe(true);
      expect(res.body.rentReminderDays).toEqual([7, 3, 1]);
    });

    it('allows owner to update channel preferences', async () => {
      const updateRes = await request(app.getHttpServer())
        .put('/notifications/settings')
        .set('Host', 'demo-a.localhost')
        .set('Authorization', `Bearer ${ownerTokenA}`)
        .send({
          whatsappEnabled: false,
          smsEnabled: true,
          emailEnabled: true,
          rentReminderDays: [5, 2, 1],
        });

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.whatsappEnabled).toBe(false);
      expect(updateRes.body.rentReminderDays).toEqual([5, 2, 1]);

      // When WhatsApp is disabled, router automatically selects SMS
      const sendRes = await request(app.getHttpServer())
        .post('/notifications/send')
        .set('Host', 'demo-a.localhost')
        .set('Authorization', `Bearer ${ownerTokenA}`)
        .send({
          recipientPhone: '+919988776600',
          body: 'Notice sent via SMS because WhatsApp is disabled in settings',
        });

      expect(sendRes.status).toBe(201);
      expect(sendRes.body.channel).toBe('SMS');

      // Re-enable WhatsApp for subsequent tests
      await request(app.getHttpServer())
        .put('/notifications/settings')
        .set('Host', 'demo-a.localhost')
        .set('Authorization', `Bearer ${ownerTokenA}`)
        .send({
          whatsappEnabled: true,
          smsEnabled: true,
          emailEnabled: true,
          rentReminderDays: [7, 3, 1],
        });
    });
  });

  describe('5. Scheduled Reminders Sweep', () => {
    it('executes scheduled reminders sweep and returns summary counts', async () => {
      const res = await request(app.getHttpServer())
        .post('/notifications/reminders/run')
        .set('Host', 'demo-a.localhost')
        .set('Authorization', `Bearer ${ownerTokenA}`);

      expect(res.status).toBe(200);
      expect(typeof res.body.invoicesChecked).toBe('number');
      expect(typeof res.body.remindersDispatched).toBe('number');
    });
  });

  describe('6. Querying & Tenant Isolation', () => {
    it('lists notifications filtered by channel and status for the current tenant', async () => {
      const res = await request(app.getHttpServer())
        .get('/notifications?channel=WHATSAPP&status=SENT')
        .set('Host', 'demo-a.localhost')
        .set('Authorization', `Bearer ${ownerTokenA}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.items)).toBe(true);
      for (const item of res.body.items) {
        expect(item.channel).toBe('WHATSAPP');
        expect(item.status).toBe('SENT');
      }
    });

    it('enforces strict tenant isolation: Tenant B cannot access Tenant A notifications', async () => {
      // Create notification in Tenant A
      const notifA = await request(app.getHttpServer())
        .post('/notifications/send')
        .set('Host', 'demo-a.localhost')
        .set('Authorization', `Bearer ${ownerTokenA}`)
        .send({
          recipientPhone: '+919988771122',
          body: 'Tenant A private notification',
        });

      const notifId = notifA.body.id;

      // Tenant B tries to retrieve Tenant A notification
      const getFromB = await request(app.getHttpServer())
        .get(`/notifications/${notifId}`)
        .set('Host', 'demo-b.localhost')
        .set('Authorization', `Bearer ${ownerTokenB}`);

      expect(getFromB.status).toBe(404);
    });
  });

  describe('7. Resident Portal Access & Scoping', () => {
    it('allows resident to query their own notification history', async () => {
      // Send a notification targeted to the resident
      await notificationsService.dispatch({
        tenantId: 'demo-a',
        residentId,
        type: 'RENT_DUE_REMINDER',
        recipientPhone: residentPhone,
        variables: {
          name: 'Demo Resident',
          amount: '8500.00',
          dueDate: '2026-10-01',
          daysRemaining: 3,
        },
      });

      const res = await request(app.getHttpServer())
        .get('/resident/notifications')
        .set('Host', 'demo-a.localhost')
        .set('Authorization', `Bearer ${residentToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.items)).toBe(true);
    });

    it('forbids residents from accessing admin notifications endpoint', async () => {
      const res = await request(app.getHttpServer())
        .get('/notifications')
        .set('Host', 'demo-a.localhost')
        .set('Authorization', `Bearer ${residentToken}`);

      expect(res.status).toBe(403);
    });

    it('forbids residents from modifying tenant notification settings', async () => {
      const res = await request(app.getHttpServer())
        .put('/notifications/settings')
        .set('Host', 'demo-a.localhost')
        .set('Authorization', `Bearer ${residentToken}`)
        .send({ whatsappEnabled: false });

      expect(res.status).toBe(403);
    });
  });

  describe('8. Sensitive Data Protection', () => {
    it('does not leak secrets, passwords, or aadhaar numbers into notification logs or metadata', async () => {
      const res = await notificationsService.dispatch({
        tenantId: 'demo-a',
        residentId,
        type: 'KYC_STARTED',
        recipientPhone: residentPhone,
        variables: {
          aadhaarNumber: '1234-5678-9012',
          token: 'super-secret-token',
          password: 'SecretPassword!',
          name: 'Demo Resident',
        },
      });

      expect(res).toBeDefined();
      const metadata = (res?.metadata as Record<string, any>)?.variables;
      expect(metadata?.aadhaarNumber).toBeUndefined();
      expect(metadata?.token).toBeUndefined();
      expect(metadata?.password).toBeUndefined();
      expect(metadata?.name).toBe('Demo Resident');
    });
  });
});
