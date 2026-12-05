import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import {
  PaymentStatus,
  Prisma,
  RefundStatus,
} from '@apnaspace/database';
import type { CreateRefundInput } from '@apnaspace/validation';
import { AuditService } from '../audit/audit.service';
import { OutboxService } from '../outbox/outbox.service';
import { PrismaService } from '../prisma/prisma.service';
import { PAYMENT_PROVIDER, PaymentProvider } from './payment-provider';
import { PaymentsService } from './payments.service';

@Injectable()
export class RefundsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly paymentsService: PaymentsService,
    @Optional() @Inject(PAYMENT_PROVIDER) private readonly provider?: PaymentProvider,
    @Optional() private readonly outbox?: OutboxService,
  ) {}

  async createRefund(
    creatorUserId: string,
    creatorRole: string,
    input: CreateRefundInput,
  ) {
    const payment = await this.prisma.db.payment.findFirst({
      where: { id: input.paymentId },
    });
    if (!payment) throw new NotFoundException('Payment not found');

    if (payment.status !== PaymentStatus.SUCCESS && payment.status !== PaymentStatus.PARTIALLY_REFUNDED) {
      throw new BadRequestException(
        `Cannot create refund for payment in status ${payment.status}`,
      );
    }

    const refundAgg = await this.prisma.db.refund.aggregate({
      where: {
        paymentId: input.paymentId,
        status: { notIn: [RefundStatus.FAILED, RefundStatus.CANCELLED] },
      },
      _sum: { amountPaise: true },
    });
    const existingRefundSum = refundAgg._sum.amountPaise ?? 0;
    const available = payment.amountPaise - existingRefundSum;

    if (input.amountPaise > available) {
      throw new BadRequestException(
        `Refund amount ${input.amountPaise} exceeds available ${available}`,
      );
    }

    const refund = await this.prisma.raw.$transaction(async (tx) => {
      const created = await tx.refund.create({
        data: {
          tenantId: payment.tenantId,
          paymentId: input.paymentId,
          amountPaise: input.amountPaise,
          status: RefundStatus.REQUESTED,
          reason: input.reason,
          notes: input.notes,
          createdById: creatorUserId,
          createdByRole: creatorRole as Prisma.RefundCreateInput['createdByRole'],
        },
      });

      if (this.provider?.name === 'STUB') {
        await tx.refund.update({
          where: { id: created.id },
          data: {
            status: RefundStatus.SUCCESS,
            processedAt: new Date(),
          },
        });

        const totalRefunded = existingRefundSum + input.amountPaise;
        const newStatus =
          totalRefunded >= payment.amountPaise
            ? PaymentStatus.REFUNDED
            : PaymentStatus.PARTIALLY_REFUNDED;

        await tx.payment.update({
          where: { id: input.paymentId },
          data: { status: newStatus },
        });

        if (this.outbox) {
          await this.outbox.recordEvent(tx, {
            eventType: 'payments.payment.reversed',
            tenantId: payment.tenantId,
            aggregateId: input.paymentId,
            payload: {
              paymentId: input.paymentId,
              refundId: created.id,
              invoiceId: payment.invoiceId,
              amount: -Math.abs(input.amountPaise),
              currency: 'INR',
              method: payment.method,
              reason: input.reason,
              reversedAt: new Date().toISOString(),
            },
          });
        }

        return await tx.refund.findFirst({ where: { id: created.id } });
      }

      return created;
    });

    await this.audit.log({
      action: 'PAYMENT_REFUND_CREATED',
      entityType: 'refund',
      entityId: refund!.id,
      metadata: {
        paymentId: input.paymentId,
        amountPaise: input.amountPaise,
        reason: input.reason ?? null,
        status: refund!.status,
      },
    });

    return { success: true, data: refund };
  }

  async getRefund(id: string, viewer?: { id: string; role?: string }) {
    const refund = await this.prisma.db.refund.findFirst({
      where: { id },
      include: {
        payment: { include: { resident: true } },
      },
    });
    if (!refund) throw new NotFoundException('Refund not found');

    if (viewer?.role === 'RESIDENT') {
      if (!refund.payment?.resident || refund.payment.resident.userId !== viewer.id) {
        throw new ForbiddenException();
      }
    }

    return { success: true, data: refund };
  }

  async listForPayment(paymentId: string) {
    const refunds = await this.prisma.db.refund.findMany({
      where: { paymentId },
      orderBy: { createdAt: 'desc' },
    });
    return { success: true, data: refunds };
  }
}
