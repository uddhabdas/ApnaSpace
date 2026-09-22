import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import {
  PaymentProvider as PaymentProviderEnum,
  PaymentStatus,
  Prisma,
  WebhookEventType,
} from '@apnaspace/database';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { TenantContext } from '../tenant/tenant-context';
import { PAYMENT_PROVIDER, PaymentProvider } from './payment-provider';
import { PaymentsService } from './payments.service';

@Injectable()
export class WebhookService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    @Inject(PAYMENT_PROVIDER) private readonly provider: PaymentProvider,
    private readonly paymentsService: PaymentsService,
  ) {}

  async handleWebhook(
    providerParam: string,
    headers: Record<string, string | string[] | undefined>,
    rawBody: string,
    body: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    try {
      if (providerParam.toLowerCase() !== this.provider.name.toLowerCase()) {
        throw new BadRequestException('Provider mismatch');
      }

      const verified = await this.provider.verifyWebhookSignature({
        headers,
        rawBody,
      });
      if (!verified) {
        throw new BadRequestException('Invalid webhook signature');
      }

      const parsed = this.provider.parseWebhookEvent(body);

      const existingTx = await this.prisma.raw.paymentTransaction.findFirst({
        where: { providerEventId: parsed.providerEventId },
      });
      if (existingTx) {
        return {
          success: true,
          idempotent: true,
          transactionId: existingTx.id,
        };
      }

      const payment = await this.prisma.raw.payment.findFirst({
        where: { providerPaymentId: parsed.providerPaymentId },
      });
      if (!payment) {
        await this.audit.log({
          action: 'WEBHOOK_PAYMENT_NOT_FOUND',
          entityType: 'payment',
          metadata: {
            providerPaymentId: parsed.providerPaymentId,
            providerEventId: parsed.providerEventId,
            eventType: parsed.eventType,
          } as Prisma.InputJsonValue,
        });
        return { success: true, paymentNotFound: true };
      }

      const tenantId = payment.tenantId;

      return await TenantContext.run({ tenantId }, async () => {
        await this.prisma.raw.$transaction(async (tx) => {
          await tx.paymentTransaction.create({
            data: {
              tenantId,
              paymentId: payment.id,
              provider: this.provider.name as PaymentProviderEnum,
              providerPaymentId: parsed.providerPaymentId,
              providerOrderId: parsed.providerOrderId,
              providerEventId: parsed.providerEventId,
              eventType: parsed.eventType as WebhookEventType,
              status: parsed.status as PaymentStatus,
              amountPaise: parsed.amountPaise,
              rawPayloadHash: parsed.rawPayloadHash,
              verified: true,
            },
          });

          switch (parsed.eventType) {
            case 'PAYMENT_SUCCESS':
              await this.paymentsService.handleProviderSuccess(
                payment.id,
                {
                  providerPaymentId: parsed.providerPaymentId,
                  providerOrderId: parsed.providerOrderId,
                  providerEventId: parsed.providerEventId,
                  amountPaise: parsed.amountPaise,
                },
                tx,
              );
              break;
            case 'PAYMENT_FAILED':
              await this.paymentsService.handleProviderFailure(
                payment.id,
                {
                  providerPaymentId: parsed.providerPaymentId,
                  providerOrderId: parsed.providerOrderId,
                  providerEventId: parsed.providerEventId,
                  failureReason: parsed.failureReason,
                },
                tx,
              );
              break;
            case 'PAYMENT_EXPIRED':
              await this.paymentsService.expirePayment(payment.id, tx);
              break;
            case 'REFUND_SUCCESS':
            case 'REFUND_FAILED':
              break;
          }
        });

        await this.audit.log({
          action: 'WEBHOOK_PROCESSED',
          entityType: 'payment',
          entityId: payment.id,
          metadata: {
            eventType: parsed.eventType,
            providerEventId: parsed.providerEventId,
            providerPaymentId: parsed.providerPaymentId,
          } as Prisma.InputJsonValue,
        });

        return { success: true, idempotent: false };
      });
    } catch (err) {
      if (err instanceof BadRequestException) {
        throw err;
      }
      await this.audit.log({
        action: 'WEBHOOK_HANDLER_ERROR',
        entityType: 'payment',
        metadata: {
          provider: this.provider.name,
          providerParam,
          error: err instanceof Error ? err.message : String(err),
          body,
        } as Prisma.InputJsonValue,
      });
      return { success: true, error: true };
    }
  }
}
