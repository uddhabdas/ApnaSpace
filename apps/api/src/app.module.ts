import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { LoggerModule } from 'nestjs-pino';
import { AllExceptionsFilter } from './common/all-exceptions.filter';
import { AuditModule } from './audit/audit.module';
import { AuthModule } from './auth/auth.module';
import { HealthModule } from './health/health.module';
import { KycModule } from './kyc/kyc.module';
import { BillingModule } from './billing/billing.module';
import { PaymentsModule } from './payments/payments.module';
import { PrismaModule } from './prisma/prisma.module';
import { PropertyModule } from './property/property.module';
import { ResidentsModule } from './residents/residents.module';
import { NotificationsModule } from './notifications/notifications.module';
import { PlatformModule } from './platform/platform.module';
import { PublicDiscoveryModule } from './public-discovery/public-discovery.module';
import { SubscriptionsModule } from './subscriptions/subscriptions.module';
import { OutboxModule } from './outbox/outbox.module';
import { WarehouseModule } from './warehouse/warehouse.module';
import { StorageModule } from './storage/storage.module';
import { ComplianceModule } from './compliance/compliance.module';
import { OperationsModule } from './operations/operations.module';
import { GrowthModule } from './growth/growth.module';
import { CitiesModule } from './cities/cities.module';
import { TenantInterceptor } from './tenant/tenant.interceptor';
import { TenantModule } from './tenant/tenant.module';

@Module({
  imports: [
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.LOG_LEVEL ?? 'info',
        redact: ['req.headers.authorization', 'req.headers.cookie'],
      },
    }),
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 60 }],
      skipIf: () => process.env.NODE_ENV === 'test',
    }),
    PrismaModule,
    AuditModule,
    TenantModule,
    AuthModule,
    HealthModule,
    ResidentsModule,
    PropertyModule,
    KycModule,
    BillingModule,
    PaymentsModule,
    NotificationsModule,
    PlatformModule,
    PublicDiscoveryModule,
    SubscriptionsModule,
    OutboxModule,
    WarehouseModule,
    StorageModule,
    ComplianceModule,
    OperationsModule,
    GrowthModule,
    CitiesModule,
  ],
  providers: [
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_INTERCEPTOR, useClass: TenantInterceptor },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
