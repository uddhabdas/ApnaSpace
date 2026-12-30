import 'dotenv/config';
import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { Queue, Worker } from 'bullmq';
import IORedis from 'ioredis';
import { getEnv } from '@apnaspace/config';
import { PaymentStatus } from '@apnaspace/database';
import { PrismaModule } from '../../api/src/prisma/prisma.module';
import { AuditModule } from '../../api/src/audit/audit.module';
import { ResidentsModule } from '../../api/src/residents/residents.module';
import { BillingModule } from '../../api/src/billing/billing.module';
import { BillingService } from '../../api/src/billing/billing.service';
import { PrismaService } from '../../api/src/prisma/prisma.service';
import { TenantContext } from '../../api/src/tenant/tenant-context';
import { NotificationsModule } from '../../api/src/notifications/notifications.module';
import { NotificationsService } from '../../api/src/notifications/notifications.service';
import { SubscriptionsModule } from '../../api/src/subscriptions/subscriptions.module';
import { SubscriptionsService } from '../../api/src/subscriptions/subscriptions.service';
import { PaymentsService } from '../../api/src/payments/payments.service';
import { PAYMENT_PROVIDER } from '../../api/src/payments/payment-provider';
import { RazorpayPaymentProvider } from '../../api/src/payments/razorpay-payment.provider';
import { StubPaymentProvider } from '../../api/src/payments/stub-payment.provider';
import { OutboxModule } from '../../api/src/outbox/outbox.module';
import { WarehouseModule } from '../../api/src/warehouse/warehouse.module';
import { WarehouseIngestService } from '../../api/src/warehouse/warehouse-ingest.service';
import { DataQualityService } from '../../api/src/warehouse/data-quality.service';
import { AnomalyDetectionService } from '../../api/src/warehouse/anomaly-detection.service';

@Module({
  imports: [PrismaModule, AuditModule, ResidentsModule, BillingModule, NotificationsModule, SubscriptionsModule, OutboxModule, WarehouseModule],
  providers: [
    {
      provide: PAYMENT_PROVIDER,
      useFactory: () =>
        (process.env.PAYMENT_PROVIDER ?? 'stub').toLowerCase() === 'razorpay'
          ? new RazorpayPaymentProvider()
          : new StubPaymentProvider(),
    },
    PaymentsService,
  ],
  exports: [PaymentsService, BillingModule, NotificationsModule, SubscriptionsModule, WarehouseModule],
})
class WorkerAppModule {}

const BATCH_SIZE = 50;
const CONCURRENCY = 3;

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(WorkerAppModule, {
    logger: ['error', 'warn', 'log'],
  });

  const prisma = app.get(PrismaService);
  const billingService = app.get(BillingService);
  const paymentsService = app.get(PaymentsService);
  const notificationsService = app.get(NotificationsService);
  const subscriptionsService = app.get(SubscriptionsService);
  const warehouseIngest = app.get(WarehouseIngestService);
  const dataQuality = app.get(DataQualityService);
  const anomalyDetection = app.get(AnomalyDetectionService);

  const connection = new IORedis(getEnv().REDIS_URL, {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    retryStrategy: (times) => Math.min(times * 100, 3000),
  });

  connection.on('error', (err) => {
    console.error(
      JSON.stringify({
        msg: 'worker_redis_connection_error',
        error: err.message,
      }),
    );
  });

  const paymentExpiryQueue = new Queue('payment-expiry', { connection });
  const invoiceOverdueQueue = new Queue('invoice-overdue', { connection });
  const notificationsQueue = new Queue('notifications', { connection });
  const notificationRemindersQueue = new Queue('notification-reminders', { connection });
  const subscriptionLifecycleQueue = new Queue('subscription-lifecycle', { connection });
  const warehouseMicrobatchQueue = new Queue('warehouse-microbatch', { connection });
  const warehouseBatchQueue = new Queue('warehouse-batch', { connection });

  const subscriptionLifecycleWorker = new Worker(
    'subscription-lifecycle',
    async (job) => {
      if (job.name === 'sweep-subscription-lifecycle') {
        try {
          const sweepResult = await subscriptionsService.runLifecycleSweep();
          console.info(
            JSON.stringify({
              msg: 'subscription_lifecycle_sweep_completed',
              results: sweepResult,
            }),
          );
        } catch (err) {
          console.error(
            JSON.stringify({
              msg: 'subscription_lifecycle_sweep_failed',
              error: err instanceof Error ? err.message : String(err),
            }),
          );
        }
      }
    },
    { connection, concurrency: 1 },
  );

  const paymentExpiryWorker = new Worker(
    'payment-expiry',
    async (job) => {
      if (job.name === 'scan-expired-payments') {
        let cursor: string | undefined;
        let totalProcessed = 0;
        const now = new Date();

        let hasMore = true;
        while (hasMore) {
          const candidates = await prisma.raw.payment.findMany({
            where: {
              status: { in: [PaymentStatus.PENDING, PaymentStatus.INITIATED] },
              expiresAt: { not: null, lt: now },
              ...(cursor ? { id: { gt: cursor } } : {}),
            },
            orderBy: { id: 'asc' },
            take: BATCH_SIZE,
            select: { id: true, tenantId: true, amountPaise: true, providerPaymentId: true },
          });

          if (candidates.length === 0) {
            hasMore = false;
            break;
          }

          for (const payment of candidates) {
            try {
              await TenantContext.run({ tenantId: payment.tenantId }, async () => {
                await paymentsService.expirePayment(payment.id);
              });
              totalProcessed += 1;
            } catch (err) {
              console.error(
                JSON.stringify({
                  msg: 'payment_expiry_failed',
                  paymentId: payment.id,
                  tenantId: payment.tenantId,
                  error: err instanceof Error ? err.message : String(err),
                }),
              );
            }
          }

          if (candidates.length < BATCH_SIZE) {
            hasMore = false;
            break;
          }
          cursor = candidates[candidates.length - 1]!.id;
        }

        console.info(
          JSON.stringify({
            msg: 'payment_expiry_sweep_done',
            processed: totalProcessed,
          }),
        );

        return { processed: totalProcessed };
      }

      return { ok: true, job: job.name };
    },
    { connection, concurrency: CONCURRENCY },
  );

  const invoiceOverdueWorker = new Worker(
    'invoice-overdue',
    async (job) => {
      if (job.name === 'mark-overdue-invoices') {
        const result = await billingService.markOverdueInvoices();
        console.info(
          JSON.stringify({
            msg: 'invoice_overdue_sweep_done',
            marked: result.data.marked,
          }),
        );
        return result.data;
      }

      return { ok: true, job: job.name };
    },
    { connection, concurrency: 1 },
  );

  const notificationsWorker = new Worker(
    'notifications',
    async (job) => {
      if (job.name === 'send-notification') {
        const result = await notificationsService.processNotification(job.data.notificationId);
        return { success: !!result, notificationId: job.data.notificationId };
      }
      return { ok: true, job: job.name };
    },
    { connection, concurrency: CONCURRENCY },
  );

  const notificationRemindersWorker = new Worker(
    'notification-reminders',
    async (job) => {
      if (job.name === 'sweep-scheduled-reminders') {
        const result = await notificationsService.runScheduledReminders();
        console.info(
          JSON.stringify({
            msg: 'notification_reminders_sweep_done',
            ...result,
          }),
        );
        return result;
      }
      return { ok: true, job: job.name };
    },
    { connection, concurrency: 1 },
  );

  paymentExpiryWorker.on('failed', (job, err) => {
    console.error(
      JSON.stringify({
        msg: 'payment_expiry_job_failed',
        id: job?.id,
        name: job?.name,
        error: err.message,
      }),
    );
  });

  invoiceOverdueWorker.on('failed', (job, err) => {
    console.error(
      JSON.stringify({
        msg: 'invoice_overdue_job_failed',
        id: job?.id,
        name: job?.name,
        error: err.message,
      }),
    );
  });

  notificationsWorker.on('failed', (job, err) => {
    console.error(
      JSON.stringify({
        msg: 'notifications_job_failed',
        id: job?.id,
        name: job?.name,
        error: err.message,
      }),
    );
  });

  notificationRemindersWorker.on('failed', (job, err) => {
    console.error(
      JSON.stringify({
        msg: 'notification_reminders_job_failed',
        id: job?.id,
        name: job?.name,
        error: err.message,
      }),
    );
  });

  paymentExpiryWorker.on('completed', (job) => {
    console.info(
      JSON.stringify({
        msg: 'payment_expiry_job_completed',
        id: job.id,
        name: job.name,
      }),
    );
  });

  invoiceOverdueWorker.on('completed', (job) => {
    console.info(
      JSON.stringify({
        msg: 'invoice_overdue_job_completed',
        id: job.id,
        name: job.name,
      }),
    );
  });

  notificationsWorker.on('completed', (job) => {
    console.info(
      JSON.stringify({
        msg: 'notifications_job_completed',
        id: job.id,
        name: job.name,
      }),
    );
  });

  notificationRemindersWorker.on('completed', (job) => {
    console.info(
      JSON.stringify({
        msg: 'notification_reminders_job_completed',
        id: job.id,
        name: job.name,
      }),
    );
  });

  await paymentExpiryQueue.waitUntilReady();
  await invoiceOverdueQueue.waitUntilReady();
  await notificationsQueue.waitUntilReady();
  await notificationRemindersQueue.waitUntilReady();

  await paymentExpiryQueue.add(
    'scan-expired-payments',
    {},
    {
      repeat: { every: 5 * 60 * 1000 },
      removeOnComplete: 20,
      removeOnFail: 50,
      jobId: 'payment-expiry-recurring',
    },
  );

  await invoiceOverdueQueue.add(
    'mark-overdue-invoices',
    {},
    {
      repeat: { every: 60 * 60 * 1000 },
      removeOnComplete: 20,
      removeOnFail: 50,
      jobId: 'invoice-overdue-recurring',
    },
  );

  await notificationRemindersQueue.add(
    'sweep-scheduled-reminders',
    {},
    {
      repeat: { every: 60 * 60 * 1000 },
      removeOnComplete: 20,
      removeOnFail: 50,
      jobId: 'notification-reminders-recurring',
    },
  );

  await subscriptionLifecycleQueue.add(
    'sweep-subscription-lifecycle',
    {},
    {
      repeat: { every: 60 * 60 * 1000 },
      removeOnComplete: 20,
      removeOnFail: 50,
      jobId: 'subscription-lifecycle-recurring',
    },
  );

  const warehouseMicrobatchWorker = new Worker(
    'warehouse-microbatch',
    async () => {
      return warehouseIngest.ingestFromOutbox(200);
    },
    { connection, concurrency: 1 },
  );

  const warehouseBatchWorker = new Worker(
    'warehouse-batch',
    async () => {
      await warehouseIngest.syncDimensions();
      await warehouseIngest.snapshotDailyOccupancy();
      await dataQuality.runAllChecks();
      await anomalyDetection.detectAnomalies();
      return { ok: true };
    },
    { connection, concurrency: 1 },
  );

  await warehouseMicrobatchQueue.add(
    'ingest-outbox-microbatch',
    {},
    {
      repeat: { every: 2 * 60 * 1000 },
      removeOnComplete: 20,
      removeOnFail: 50,
      jobId: 'warehouse-microbatch-recurring',
    },
  );

  await warehouseBatchQueue.add(
    'warehouse-scheduled-batch',
    {},
    {
      repeat: { every: 60 * 60 * 1000 },
      removeOnComplete: 20,
      removeOnFail: 50,
      jobId: 'warehouse-batch-recurring',
    },
  );

  console.info(
    JSON.stringify({
      msg: 'apnaspace_worker_started',
      queues: [
        'payment-expiry',
        'invoice-overdue',
        'notifications',
        'notification-reminders',
        'subscription-lifecycle',
        'warehouse-microbatch',
        'warehouse-batch',
      ],
      concurrency: CONCURRENCY,
      batchSize: BATCH_SIZE,
    }),
  );

  const shutdown = async (signal: string) => {
    console.info(
      JSON.stringify({
        msg: 'apnaspace_worker_shutdown_started',
        signal,
      }),
    );

    try {
      await paymentExpiryWorker.close();
      await invoiceOverdueWorker.close();
      await notificationsWorker.close();
      await notificationRemindersWorker.close();
      await subscriptionLifecycleWorker.close();
      await warehouseMicrobatchWorker.close();
      await warehouseBatchWorker.close();
      await paymentExpiryQueue.close();
      await invoiceOverdueQueue.close();
      await notificationsQueue.close();
      await notificationRemindersQueue.close();
      await subscriptionLifecycleQueue.close();
      await warehouseMicrobatchQueue.close();
      await warehouseBatchQueue.close();
      await connection.quit();
      await app.close();
    } catch (err) {
      console.error(
        JSON.stringify({
          msg: 'apnaspace_worker_shutdown_error',
          error: err instanceof Error ? err.message : String(err),
        }),
      );
    }

    console.info(
      JSON.stringify({
        msg: 'apnaspace_worker_shutdown_complete',
      }),
    );

    process.exit(0);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

void bootstrap().catch((err) => {
  console.error(
    JSON.stringify({
      msg: 'apnaspace_worker_bootstrap_failed',
      error: err instanceof Error ? err.message : String(err),
      stack: err instanceof Error ? err.stack : undefined,
    }),
  );
  process.exit(1);
});
