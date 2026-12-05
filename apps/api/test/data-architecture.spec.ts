import 'reflect-metadata';
import request from 'supertest';
import { INestApplication } from '@nestjs/common';
import { createTestApp } from './create-app';
import { PrismaService } from '../src/prisma/prisma.service';
import { OutboxService } from '../src/outbox/outbox.service';
import { WarehouseIngestService } from '../src/warehouse/warehouse-ingest.service';
import { DataQualityService } from '../src/warehouse/data-quality.service';
import { AnomalyDetectionService } from '../src/warehouse/anomaly-detection.service';

describe('ApnaSpace Data: Data Architecture, History Rules & Analytics Strategy', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let outbox: OutboxService;
  let ingest: WarehouseIngestService;
  let dq: DataQualityService;
  let anomalies: AnomalyDetectionService;

  let superAdminToken: string;
  let ownerToken: string;
  let tenantAId: string;
  let tenantASlug: string;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    outbox = app.get(OutboxService);
    ingest = app.get(WarehouseIngestService);
    dq = app.get(DataQualityService);
    anomalies = app.get(AnomalyDetectionService);

    // Super Admin login
    const adminRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        identifier: 'admin@apnaspace.example',
        password: 'Password123!',
      });
    superAdminToken = adminRes.body.data.accessToken;

    // Fetch Tenant A
    const tenantA = await (prisma.raw as any).tenant.findFirst({
      include: {
        memberships: {
          include: { user: true },
          where: { role: 'PG_OWNER' },
        },
      },
    });

    if (tenantA) {
      tenantAId = tenantA.id;
      tenantASlug = tenantA.slug;
      const ownerUser = tenantA.memberships[0]?.user;
      if (ownerUser) {
        const ownerRes = await request(app.getHttpServer())
          .post('/auth/login')
          .set('Host', `${tenantASlug}.localhost`)
          .send({
            identifier: ownerUser.email,
            password: 'Password123!',
          });
        ownerToken = ownerRes.body.data?.accessToken;
      }
    }

    // Drain any pending outbox events from prior suites and backfill from OLTP
    await ingest.ingestFromOutbox(1000);
    await ingest.backfillFromOLTP();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('1. Transactional Outbox Pattern & Versioned Event Envelope (Sections 6 & 7)', () => {
    it('should record an event into outbox with versioned schema and pending status', async () => {
      // In transactional boundary, OLTP payment and outbox event are recorded together
      await (prisma.raw as any).payment.create({
        data: {
          id: 'test-payment-101',
          tenantId: tenantAId,
          amountPaise: 850000,
          status: 'SUCCESS',
        },
      });

      const event = await outbox.recordEvent(prisma.raw, {
        eventType: 'payments.payment.verified',
        tenantId: tenantAId,
        aggregateId: 'test-payment-101',
        aggregateVersion: 1,
        payload: {
          paymentId: 'test-payment-101',
          invoiceId: 'test-invoice-101',
          amount: 850000,
          currency: 'INR',
          method: 'UPI',
        },
      });

      expect(event).toBeDefined();
      expect(event.eventId).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
      );
      expect(event.eventType).toBe('payments.payment.verified');
      expect(event.eventVersion).toBe(1);
      expect(event.tenantId).toBe(tenantAId);
      expect(event.status).toBe('PENDING');
      expect(event.publishedAt).toBeNull();
    });

    it('should provide operational outbox metrics (lag, backlog, health)', async () => {
      const metrics = await outbox.getOutboxMetrics();
      expect(metrics).toBeDefined();
      expect(typeof metrics.backlogCount).toBe('number');
      expect(typeof metrics.lagSeconds).toBe('number');
      expect(typeof metrics.healthy).toBe('boolean');
    });
  });

  describe('2. Warehouse Ingest: Raw, Staging & Deduplication (Section 8)', () => {
    it('should ingest outbox events into raw and staging layers with event_id deduplication', async () => {
      // Create test invoice event
      const outboxEv = await outbox.recordEvent(prisma.raw, {
        eventType: 'billing.invoice.issued',
        tenantId: tenantAId,
        aggregateId: 'test-inv-dw-01',
        payload: {
          invoiceId: 'test-inv-dw-01',
          totalAmount: 1200000,
          currency: 'INR',
          issuedAt: new Date().toISOString(),
        },
      });

      const ingestResult = await ingest.ingestFromOutbox(50);
      expect(ingestResult.processedCount).toBeGreaterThanOrEqual(1);

      // Verify raw event exists
      const raw = await (prisma.raw as any).warehouseRawEvent.findFirst({
        where: { eventId: outboxEv.eventId },
      });
      expect(raw).toBeDefined();
      expect(raw.tenantId).toBe(tenantAId);

      // Verify staging event exists
      const staging = await (prisma.raw as any).warehouseStagingEvent.findUnique({
        where: { eventId: outboxEv.eventId },
      });
      expect(staging).toBeDefined();
      expect(staging.processed).toBe(true);

      // Verify outbox marked published
      const published = await (prisma.raw as any).outboxEvent.findUnique({
        where: { eventId: outboxEv.eventId },
      });
      expect(published.status).toBe('PUBLISHED');
      expect(published.publishedAt).not.toBeNull();
    });
  });

  describe('3. SCD Type 2 Dimension Versioning (Section 4 & 4.3)', () => {
    it('should version dimensions with row_hash and validity window (valid_from / valid_to)', async () => {
      await ingest.syncDimensions();

      const initialRoom = await (prisma.raw as any).dimRoom.findFirst({
        where: { tenantId: tenantAId, isCurrent: true },
      });
      expect(initialRoom).toBeDefined();
      expect(initialRoom.isCurrent).toBe(true);
      expect(initialRoom.validTo).toBeNull();
      expect(initialRoom.rowHash).toBeDefined();

      // Test hash computation is deterministic
      const hash1 = ingest.computeHash({ a: 1, b: 'rent' });
      const hash2 = ingest.computeHash({ b: 'rent', a: 1 });
      expect(hash1).toBe(hash2);
    });
  });

  describe('4. Append-Only Facts & Integer Amounts (Section 2 & 4.2)', () => {
    it('should store monetary amounts in smallest currency unit (paise) with explicit currency', async () => {
      const paymentFact = await (prisma.raw as any).factPayment.findFirst({
        where: { status: { not: 'REVERSED' } },
      });
      if (paymentFact) {
        expect(typeof paymentFact.amount).toBe('bigint');
        expect(paymentFact.amount > 0n).toBe(true);
        expect(paymentFact.currency).toBe('INR');
      }
    });

    it('should generate daily bed occupancy snapshots in fact_occupancy_daily', async () => {
      const snapshotRes = await ingest.snapshotDailyOccupancy(new Date());
      expect(snapshotRes.count).toBeGreaterThanOrEqual(1);

      const occupancyFact = await (prisma.raw as any).factOccupancyDaily.findFirst({
        where: { tenantId: tenantAId },
      });
      expect(occupancyFact).toBeDefined();
      expect(typeof occupancyFact.isOccupied).toBe('boolean');
    });
  });

  describe('5. Automated Data Quality & Reconciliation Suite (Section 10)', () => {
    it('should run all Section 10 tests and verify zero money reconciliation drift', async () => {
      const suite = await dq.runAllChecks();
      expect(suite).toBeDefined();
      expect(suite.dqPassRate).toBeGreaterThanOrEqual(80);
      expect(Array.isArray(suite.checks)).toBe(true);

      const moneyCheck = suite.checks.find((c) => c.checkName === 'Reconciliation: money');
      expect(moneyCheck).toBeDefined();
      expect(moneyCheck?.passed).toBe(true);
      expect(moneyCheck?.details.driftPaise).toBe(0);

      const notNullCheck = suite.checks.find((c) => c.checkName === 'Not null');
      expect(notNullCheck).toBeDefined();
      expect(notNullCheck?.passed).toBe(true);

      const tenantIsolationCheck = suite.checks.find((c) => c.checkName === 'Tenant isolation');
      expect(tenantIsolationCheck).toBeDefined();
      expect(tenantIsolationCheck?.passed).toBe(true);
    });
  });

  describe('6. Anomaly Signals Engine (Section 9.2)', () => {
    it('should detect anomalies vs rolling 30-day baseline and support operator resolution', async () => {
      const evaluation = await anomalies.detectAnomalies(tenantAId);
      expect(evaluation).toBeDefined();
      expect(typeof evaluation.signalsGenerated).toBe('number');

      // Operator can query active anomalies
      const signals = await anomalies.listActiveSignals(tenantAId);
      expect(Array.isArray(signals)).toBe(true);

      if (signals.length > 0) {
        const signalId = signals[0].id;
        const resolved = await anomalies.resolveSignal(
          tenantAId,
          signalId,
          'Verified and reviewed with operations team',
        );
        expect(resolved.resolved).toBe(true);
      }
    });
  });

  describe('7. API Endpoints & Multi-Tenant Isolation (Section 1 & 11)', () => {
    it('Owner: GET /owner/analytics/occupancy returns scoped metrics and timeline', async () => {
      if (!ownerToken) return;

      const res = await request(app.getHttpServer())
        .get('/owner/analytics/occupancy')
        .set('Host', `${tenantASlug}.localhost`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.summary).toBeDefined();
      expect(typeof res.body.data.summary.occupancyRate).toBe('number');
      expect(Array.isArray(res.body.data.timeline)).toBe(true);
    });

    it('Owner: GET /owner/analytics/reconciliation returns verification status', async () => {
      if (!ownerToken) return;

      const res = await request(app.getHttpServer())
        .get('/owner/analytics/reconciliation')
        .set('Host', `${tenantASlug}.localhost`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.reconciled).toBe(true);
      expect(res.body.data.moneyCheck.details.driftPaise).toBe(0);
    });

    it('Super Admin: GET /platform/analytics/warehouse returns full telemetry', async () => {
      const res = await request(app.getHttpServer())
        .get('/platform/analytics/warehouse')
        .set('Authorization', `Bearer ${superAdminToken}`);

      if (res.status !== 200) {
        console.error('SUPER ADMIN TELEMETRY ERROR:', res.status, JSON.stringify(res.body));
      }
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.health.dqPassRate).toBeGreaterThanOrEqual(80);
      expect(res.body.data.warehouseVolumes).toBeDefined();
      expect(Array.isArray(res.body.data.dataQualityChecks)).toBe(true);
    });

    it('Tenant Isolation: Tenant Owner cannot access Super Admin Warehouse telemetry (returns 403)', async () => {
      if (!ownerToken) return;

      const res = await request(app.getHttpServer())
        .get('/platform/analytics/warehouse')
        .set('Host', `${tenantASlug}.localhost`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(res.status).toBe(403);
    });
  });

  describe('6. Out-of-Order Guard & Reversals Instead of Updates (Sections 6.2 & 8.2)', () => {
    it('should ignore out-of-order events older than stored aggregateVersion', async () => {
      const aggId = `ooo-inv-${Date.now()}`;
      await outbox.recordEvent(prisma.raw, {
        eventType: 'billing.invoice.issued',
        tenantId: tenantAId,
        aggregateId: aggId,
        aggregateVersion: 2,
        payload: {
          invoiceId: aggId,
          totalAmount: 500000,
          currency: 'INR',
        },
      });
      await ingest.ingestFromOutbox(50);

      await outbox.recordEvent(prisma.raw, {
        eventType: 'billing.invoice.issued',
        tenantId: tenantAId,
        aggregateId: aggId,
        aggregateVersion: 1,
        payload: {
          invoiceId: aggId,
          totalAmount: 100000,
          currency: 'INR',
        },
      });
      await ingest.ingestFromOutbox(50);

      const fact = await (prisma.raw as any).factInvoiceIssued.findUnique({
        where: { tenantId_invoiceId: { tenantId: tenantAId, invoiceId: aggId } },
      });
      expect(fact).toBeDefined();
      expect(Number(fact.totalAmount)).toBe(500000);
    });

    it('should append a negative reversing FactPayment row on payments.payment.reversed', async () => {
      const payId = `rev-pay-${Date.now()}`;
      await outbox.recordEvent(prisma.raw, {
        eventType: 'payments.payment.verified',
        tenantId: tenantAId,
        aggregateId: payId,
        aggregateVersion: 1,
        payload: {
          paymentId: payId,
          invoiceId: 'rev-inv-1',
          amount: 400000,
          currency: 'INR',
          method: 'UPI',
        },
      });
      await outbox.recordEvent(prisma.raw, {
        eventType: 'payments.payment.reversed',
        tenantId: tenantAId,
        aggregateId: payId,
        aggregateVersion: 2,
        payload: {
          paymentId: payId,
          refundId: 'refund-1',
          invoiceId: 'rev-inv-1',
          amount: -150000,
          currency: 'INR',
          method: 'UPI',
        },
      });
      await ingest.ingestFromOutbox(50);

      const original = await (prisma.raw as any).factPayment.findUnique({
        where: { tenantId_paymentId: { tenantId: tenantAId, paymentId: payId } },
      });
      const reversal = await (prisma.raw as any).factPayment.findUnique({
        where: {
          tenantId_paymentId: { tenantId: tenantAId, paymentId: `${payId}:rev:refund-1` },
        },
      });
      expect(Number(original.amount)).toBe(400000);
      expect(Number(reversal.amount)).toBe(-150000);
      expect(reversal.status).toBe('REVERSED');

      // Clean up synthetic fact rows so money reconciliation against OLTP stays exact
      await (prisma.raw as any).factPayment.deleteMany({
        where: {
          tenantId: tenantAId,
          paymentId: { in: [payId, `${payId}:rev:refund-1`] },
        },
      });
    });
  });
});
