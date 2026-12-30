import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { PrismaModule } from '../prisma/prisma.module';
import { PAYMENT_PROVIDER } from './payment-provider';
import { PaymentsController } from './payments.controller';
import PaymentsService from './payments.service';
import { ReceiptsService } from './receipts.service';
import { RefundsService } from './refunds.service';
import { ResidentPaymentsController } from './resident-payments.controller';
import { RazorpayPaymentProvider } from './razorpay-payment.provider';
import { StubPaymentProvider } from './stub-payment.provider';
import { WebhookController } from './webhook.controller';
import { WebhookService } from './webhook.service';

@Module({
  imports: [AuditModule, PrismaModule],
  controllers: [PaymentsController, ResidentPaymentsController, WebhookController],
  providers: [
    PaymentsService,
    WebhookService,
    ReceiptsService,
    RefundsService,
    {
      provide: PAYMENT_PROVIDER,
      useFactory: () => {
        const providerName = (process.env.PAYMENT_PROVIDER ?? 'stub').toLowerCase();
        if (providerName === 'razorpay') {
          return new RazorpayPaymentProvider();
        }
        return new StubPaymentProvider();
      },
    },
  ],
  exports: [PaymentsService, ReceiptsService, RefundsService, WebhookService],
})
export class PaymentsModule {}
