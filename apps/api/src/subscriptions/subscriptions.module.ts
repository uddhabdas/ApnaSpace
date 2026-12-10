import { Global, Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { AuditModule } from '../audit/audit.module';
import { AuthModule } from '../auth/auth.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { PAYMENT_PROVIDER } from '../payments/payment-provider';
import { createPaymentProvider } from '../payments/create-payment-provider';
import { EntitlementsService } from './entitlements.service';
import { PlansService } from './plans.service';
import { PlansController } from './plans.controller';
import { CouponsService } from './coupons.service';
import { CouponsController } from './coupons.controller';
import { SubscriptionsService } from './subscriptions.service';
import { OwnerBillingController } from './owner-billing.controller';
import { AdminSubscriptionsController } from './admin-subscriptions.controller';

@Global()
@Module({
  imports: [PrismaModule, AuditModule, AuthModule, NotificationsModule],
  controllers: [
    PlansController,
    CouponsController,
    OwnerBillingController,
    AdminSubscriptionsController,
  ],
  providers: [
    { provide: PAYMENT_PROVIDER, useFactory: () => createPaymentProvider() },
    EntitlementsService,
    PlansService,
    CouponsService,
    SubscriptionsService,
  ],
  exports: [
    EntitlementsService,
    SubscriptionsService,
    PlansService,
    CouponsService,
  ],
})
export class SubscriptionsModule {}
