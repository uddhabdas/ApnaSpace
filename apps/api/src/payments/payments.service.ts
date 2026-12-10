import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import {
  InvoiceStatus,
  PaymentMethod,
  PaymentProvider as DbPaymentProvider,
  PaymentStatus,
  Prisma,
  ResidentLifecycleStatus,
  RoleCode,
  WebhookEventType,
} from '@apnaspace/database';
import type {
  InitiatePaymentInput,
  PaymentListQuery,
  RecordManualPaymentInput,
  SubmitOfflinePaymentInput,
} from '@apnaspace/validation';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { pageMeta, skipTake } from '../common/pagination';
import { PrismaService } from '../prisma/prisma.service';
import { TenantContext } from '../tenant/tenant-context';
import {
  PAYMENT_PROVIDER,
  PaymentProvider,
} from './payment-provider';
import { OutboxService } from '../outbox/outbox.service';

type Tx = Prisma.TransactionClient;

const INVOICE_ELIGIBLE_FOR_PAYMENT: readonly InvoiceStatus[] = [
  InvoiceStatus.ISSUED,
  InvoiceStatus.PARTIALLY_PAID,
  InvoiceStatus.OVERDUE,
];

const SECRET_KEY_RE = /secret|token|key|cvv|pin/i;

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    @Inject(PAYMENT_PROVIDER) private readonly provider: PaymentProvider,
    @Optional() private readonly notifications?: NotificationsService,
    @Optional() private readonly outbox?: OutboxService,
  ) {}

  async initiatePayment(
    userId: string,
    invoiceId: string,
    input: InitiatePaymentInput,
  ) {
    const tenantId = TenantContext.requireTenantId();

    const invoice = await this.prisma.db.invoice.findFirst({
      where: { id: invoiceId },
      include: { stay: { include: { resident: true } } },
    });
    if (!invoice) throw new NotFoundException('Invoice not found');

    const resident = invoice.stay?.resident;
    if (!resident || resident.userId !== userId) {
      throw new ForbiddenException();
    }
    if (invoice.tenantId !== tenantId) {
      throw new ForbiddenException();
    }

    if (invoice.status === InvoiceStatus.PAID || invoice.totalPaise - invoice.paidPaise <= 0) {
      throw new BadRequestException('Invoice is already fully paid');
    }

    if (!INVOICE_ELIGIBLE_FOR_PAYMENT.includes(invoice.status)) {
      throw new BadRequestException(
        `Cannot pay invoice in status ${invoice.status}`,
      );
    }

    const remaining = invoice.totalPaise - invoice.paidPaise;

    if (input.amountPaise < 1) {
      throw new BadRequestException('Amount must be at least 1 paise');
    }
    if (input.amountPaise > remaining) {
      throw new BadRequestException(
        `Amount exceeds remaining balance of ${remaining} paise`,
      );
    }

    if (input.idempotencyKey) {
      const existingByIdempotency = await this.prisma.db.payment.findFirst({
        where: { idempotencyKey: input.idempotencyKey },
      });
      if (existingByIdempotency) {
        return {
          success: true,
          data: this.scrubPayment(existingByIdempotency),
          meta: { idempotent: true },
        };
      }
    }

    const activeWindowStart = new Date(Date.now() - 30 * 60 * 1000);
    const now = new Date();
    const existingActive = await this.prisma.db.payment.findFirst({
      where: {
        invoiceId,
        residentId: resident.id,
        status: { in: [PaymentStatus.PENDING, PaymentStatus.INITIATED] },
        OR: [
          { expiresAt: { gt: now } },
          { expiresAt: null, createdAt: { gt: activeWindowStart } },
        ],
      },
    });
    if (existingActive) {
      throw new ConflictException(
        'An active payment already exists for this invoice',
      );
    }

    const providerResult = await this.provider.createPayment({
      tenantId,
      paymentId: crypto.randomUUID(),
      amountPaise: input.amountPaise,
      currency: 'INR',
      residentId: resident.id,
      residentMobile: resident.mobile,
      description: `Invoice ${invoice.number}`,
      invoiceNumber: invoice.number,
      metadata: { invoiceId, residentId: resident.id },
    });

    const payment = await this.prisma.raw.$transaction(async (tx) => {
      const id = (providerResult as unknown as { paymentId?: string })
        .paymentId || crypto.randomUUID();
      const created = await tx.payment.create({
        data: {
          id,
          tenantId,
          invoiceId,
          residentId: resident.id,
          amountPaise: input.amountPaise,
          status: PaymentStatus.PENDING,
          method: PaymentMethod.ONLINE,
          provider: this.mapProviderName(this.provider.name),
          providerPaymentId: providerResult.providerPaymentId,
          providerOrderId: providerResult.providerOrderId ?? null,
          expiresAt: providerResult.expiresAt ?? null,
          gatewayMetadata:
            (providerResult.gatewayPayload as Prisma.InputJsonValue) ?? null,
          idempotencyKey: input.idempotencyKey ?? null,
        },
      });
      return created;
    });

    await this.audit.log({
      action: 'PAYMENT_CREATED',
      entityType: 'payment',
      entityId: payment.id,
      metadata: {
        invoiceId,
        residentId: resident.id,
        amountPaise: input.amountPaise,
        providerPaymentId: providerResult.providerPaymentId,
      } as Prisma.InputJsonValue,
    });
    await this.audit.log({
      action: 'PAYMENT_INITIATED',
      entityType: 'payment',
      entityId: payment.id,
      metadata: {
        provider: this.provider.name,
        method: PaymentMethod.ONLINE,
      } as Prisma.InputJsonValue,
    });

    return {
      success: true,
      data: {
        ...this.scrubPayment(payment),
        gatewayPayload: providerResult.gatewayPayload
          ? this.scrubMetadata(providerResult.gatewayPayload)
          : undefined,
      },
    };
  }

  async recordManualPayment(
    creatorUserId: string,
    creatorRole: string,
    input: RecordManualPaymentInput,
  ) {
    const tenantId = TenantContext.requireTenantId();

    const invoice = await this.prisma.db.invoice.findFirst({
      where: { id: input.invoiceId },
      include: { stay: { include: { resident: true } } },
    });
    if (!invoice) throw new NotFoundException('Invoice not found');

    if (!INVOICE_ELIGIBLE_FOR_PAYMENT.includes(invoice.status)) {
      throw new BadRequestException(
        `Cannot record payment for invoice in status ${invoice.status}`,
      );
    }

    const remaining = invoice.totalPaise - invoice.paidPaise;
    if (remaining <= 0) {
      throw new BadRequestException('Invoice is already fully paid');
    }
    if (input.amountPaise < 1) {
      throw new BadRequestException('Amount must be at least 1 paise');
    }
    if (input.amountPaise > remaining) {
      throw new BadRequestException(
        `Amount exceeds remaining balance of ${remaining} paise`,
      );
    }

    const residentId = input.residentId ?? invoice.stay?.residentId;
    if (!residentId) {
      throw new BadRequestException('No resident associated with this invoice');
    }

    const { payment, updatedInvoice } = await this.prisma.raw.$transaction(
      async (tx) => {
        const id = crypto.randomUUID();
        const payment = await tx.payment.create({
          data: {
            id,
            tenantId,
            invoiceId: input.invoiceId,
            residentId,
            amountPaise: input.amountPaise,
            status: PaymentStatus.SUCCESS,
            method: input.method as PaymentMethod,
            provider: DbPaymentProvider.MANUAL,
            reference: input.reference ?? null,
            notes: input.notes ?? null,
            receivedAt: input.receivedAt ?? new Date(),
            createdById: creatorUserId,
            createdByRole: creatorRole as RoleCode,
          },
        });

        const updatedInvoice = await this.allocateInvoicePayment(
          tx,
          input.invoiceId,
        );

        const receiptNumber = await this.nextReceiptNumber(tx, tenantId);
        await tx.receipt.create({
          data: {
            id: crypto.randomUUID(),
            tenantId,
            invoiceId: input.invoiceId,
            paymentId: payment.id,
            residentId,
            propertyId: invoice.stay?.propertyId ?? null,
            number: receiptNumber,
            amountPaise: input.amountPaise,
            method: input.method as PaymentMethod,
            paymentDate: input.receivedAt ?? new Date(),
            createdById: creatorUserId,
          },
        });

        return { payment, updatedInvoice };
      },
    );

    await this.audit.log({
      action: 'MANUAL_PAYMENT_RECORDED',
      entityType: 'payment',
      entityId: payment.id,
      metadata: {
        invoiceId: input.invoiceId,
        amountPaise: input.amountPaise,
        method: input.method,
        creatorUserId,
        creatorRole,
      } as Prisma.InputJsonValue,
    });
    await this.audit.log({
      action: 'PAYMENT_SUCCEEDED',
      entityType: 'payment',
      entityId: payment.id,
      metadata: {
        invoiceStatus: updatedInvoice.status,
        paidPaise: updatedInvoice.paidPaise,
      } as Prisma.InputJsonValue,
    });

    if (this.notifications) {
      try {
        await this.notifications.dispatch({
          tenantId,
          residentId,
          type: 'PAYMENT_SUCCESS',
          idempotencyKey: `notif:pay:${payment.id}`,
          variables: {
            amount: (payment.amountPaise / 100).toFixed(2),
            invoiceNumber: invoice.number,
            transactionId: payment.id,
          },
        });
        await this.notifications.dispatch({
          tenantId,
          residentId,
          type: 'RECEIPT_AVAILABLE',
          idempotencyKey: `notif:rcpt:${payment.id}`,
          variables: {
            amount: (payment.amountPaise / 100).toFixed(2),
            receiptNumber: payment.id,
          },
        });
      } catch {
        // Non-blocking notification dispatch
      }
    }

    return {
      success: true,
      data: {
        payment: this.scrubPayment(payment),
        invoice: updatedInvoice,
      },
    };
  }

  async recordOfflinePayment(
    userId: string,
    invoiceId: string,
    input: SubmitOfflinePaymentInput,
  ) {
    const resident = await this.prisma.db.resident.findFirst({
      where: { userId },
    });
    if (!resident) {
      throw new NotFoundException('Resident profile not found');
    }

    const invoice = await this.prisma.db.invoice.findFirst({
      where: { id: invoiceId, stay: { residentId: resident.id } },
    });
    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }

    if (!INVOICE_ELIGIBLE_FOR_PAYMENT.includes(invoice.status)) {
      throw new BadRequestException(
        `Cannot submit payment for invoice in status ${invoice.status}`,
      );
    }

    const remaining = invoice.totalPaise - invoice.paidPaise;
    if (remaining <= 0) {
      throw new BadRequestException('Invoice is already fully paid');
    }
    if (input.amountPaise < 1) {
      throw new BadRequestException('Amount must be at least 1 paise');
    }
    if (input.amountPaise > remaining) {
      throw new BadRequestException(
        `Amount exceeds remaining balance of ₹${(remaining / 100).toFixed(2)}`,
      );
    }

    const existingPending = await this.prisma.db.payment.findFirst({
      where: {
        invoiceId,
        reference: input.reference,
        status: PaymentStatus.PENDING,
      },
    });
    if (existingPending) {
      throw new ConflictException(
        'An offline payment with this reference is already pending verification',
      );
    }

    const id = crypto.randomUUID();
    const payment = await this.prisma.raw.payment.create({
      data: {
        id,
        tenantId: resident.tenantId,
        invoiceId,
        residentId: resident.id,
        amountPaise: input.amountPaise,
        status: PaymentStatus.PENDING,
        method: input.method as PaymentMethod,
        provider: DbPaymentProvider.MANUAL,
        reference: input.reference,
        utr: input.reference,
        notes: input.notes ?? null,
        receivedAt: new Date(),
        createdById: userId,
        createdByRole: RoleCode.RESIDENT,
      },
    });

    await this.audit.log({
      action: 'OFFLINE_PAYMENT_SUBMITTED',
      entityType: 'payment',
      entityId: payment.id,
      metadata: {
        invoiceId,
        residentId: resident.id,
        amountPaise: input.amountPaise,
        method: input.method,
        reference: input.reference,
      } as Prisma.InputJsonValue,
    });

    return {
      success: true,
      data: this.scrubPayment(payment),
      message: 'Offline payment submitted successfully and is pending owner verification',
    };
  }

  private async allocateInvoicePayment(tx: Tx, invoiceId: string) {
    const invoiceRows = await tx.$queryRaw<
      Array<{ id: string; total_paise: number; status: string }>
    >`
      SELECT id, total_paise, status
      FROM invoices
      WHERE id = ${invoiceId}
      FOR UPDATE
    `;
    if (!invoiceRows.length) {
      throw new NotFoundException('Invoice not found during allocation');
    }
    const invoice = invoiceRows[0];

    const sumRows = await tx.$queryRaw<Array<{ sum: bigint | number }>>`
      SELECT COALESCE(SUM(amount_paise), 0) AS sum
      FROM payments
      WHERE invoice_id = ${invoiceId} AND status = 'SUCCESS'
    `;
    const newPaid = Number(sumRows[0]?.sum ?? 0);
    const totalPaise = Number(invoice.total_paise);

    let nextStatus = invoice.status as InvoiceStatus;
    if (newPaid === 0) {
      if (invoice.status !== InvoiceStatus.OVERDUE) {
        nextStatus =
          invoice.status === InvoiceStatus.PARTIALLY_PAID
            ? InvoiceStatus.ISSUED
            : (invoice.status as InvoiceStatus);
      }
    } else if (newPaid < totalPaise) {
      nextStatus = InvoiceStatus.PARTIALLY_PAID;
    } else {
      nextStatus = InvoiceStatus.PAID;
    }

    const updated = await tx.invoice.update({
      where: { id: invoiceId },
      data: {
        paidPaise: Math.min(newPaid, totalPaise),
        status: nextStatus,
      },
    });

    if (nextStatus === InvoiceStatus.PAID) {
      await this.maybeAdvanceToReadyForCheckin(tx, invoiceId);
    }

    return updated;
  }

  private async maybeAdvanceToReadyForCheckin(tx: Tx, invoiceId: string) {
    const invoice = await tx.invoice.findUnique({
      where: { id: invoiceId },
      include: { stay: { include: { resident: true } } },
    });
    const resident = invoice?.stay?.resident;
    if (!resident || resident.lifecycleStatus !== ResidentLifecycleStatus.PAYMENT_PENDING) {
      return;
    }

    const unpaidInvoices = await tx.invoice.findMany({
      where: {
        stay: { residentId: resident.id },
        status: { in: [InvoiceStatus.ISSUED, InvoiceStatus.PARTIALLY_PAID, InvoiceStatus.OVERDUE] },
        id: { not: invoiceId },
      },
    });

    if (unpaidInvoices.length === 0) {
      await tx.resident.update({
        where: { id: resident.id },
        data: { lifecycleStatus: ResidentLifecycleStatus.READY_FOR_CHECKIN },
      });
      await this.audit.log({
        action: 'RESIDENT_LIFECYCLE_CHANGED',
        entityType: 'resident',
        entityId: resident.id,
        metadata: {
          from: ResidentLifecycleStatus.PAYMENT_PENDING,
          to: ResidentLifecycleStatus.READY_FOR_CHECKIN,
          trigger: 'INVOICE_PAID',
          invoiceId,
        } as Prisma.InputJsonValue,
      });
    }
  }

  async getPayment(id: string, viewer?: { id: string; role?: string }) {
    const payment = await this.prisma.db.payment.findFirst({
      where: { id },
      include: {
        invoice: true,
        resident: { include: { profile: true, user: true } },
        transactions: true,
      },
    });
    if (!payment) throw new NotFoundException('Payment not found');

    if (viewer?.role === 'RESIDENT') {
      if (payment.resident?.userId !== viewer.id) {
        throw new ForbiddenException();
      }
    }

    return { success: true, data: this.scrubPayment(payment) };
  }

  async listMyPayments(userId: string, query: PaymentListQuery) {
    const resident = await this.prisma.db.resident.findFirst({
      where: { userId },
    });
    if (!resident) throw new NotFoundException('Resident not found');

    return this.listPayments({
      ...query,
      residentId: resident.id,
    });
  }

  async listPayments(query: PaymentListQuery) {
    const where: Prisma.PaymentWhereInput = {
      ...(query.status ? { status: query.status as PaymentStatus } : {}),
      ...(query.method ? { method: query.method as PaymentMethod } : {}),
      ...(query.invoiceId ? { invoiceId: query.invoiceId } : {}),
      ...(query.residentId ? { residentId: query.residentId } : {}),
      ...(query.fromDate ? { createdAt: { gte: query.fromDate } } : {}),
      ...(query.toDate ? { createdAt: { lte: query.toDate } } : {}),
      ...(query.search
        ? {
            OR: [
              {
                invoice: { number: { contains: query.search, mode: 'insensitive' as const } },
              },
              {
                resident: {
                  profile: { fullName: { contains: query.search, mode: 'insensitive' as const } },
                },
              },
              { reference: { contains: query.search, mode: 'insensitive' as const } },
              { providerPaymentId: { contains: query.search, mode: 'insensitive' as const } },
              { providerOrderId: { contains: query.search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.db.payment.count({ where }),
      this.prisma.db.payment.findMany({
        where,
        ...skipTake(query.page, query.limit),
        orderBy: { createdAt: 'desc' },
        include: {
          invoice: { select: { id: true, number: true, status: true } },
          resident: {
            include: { profile: { select: { fullName: true } } },
          },
        },
      }),
    ]);

    const data = items.map((p) => ({
      ...this.scrubPayment(p),
      invoiceNumber: (p as unknown as { invoice?: { number?: string } }).invoice?.number ?? null,
      residentName:
        (p as unknown as { resident?: { profile?: { fullName?: string | null } } }).resident
          ?.profile?.fullName ?? null,
    }));

    return { success: true, data, meta: pageMeta(total, query.page, query.limit) };
  }

  async getPaymentDashboardStats() {
    const tenantId = TenantContext.requireTenantId();

    const statusAgg = await this.prisma.raw.payment.groupBy({
      by: ['status'],
      where: { tenantId },
      _sum: { amountPaise: true },
      _count: { status: true },
    });

    const totalCollected =
      statusAgg
        .find((r) => r.status === PaymentStatus.SUCCESS)
        ?._sum.amountPaise ?? 0;

    const pendingAmount =
      statusAgg
        .filter(
          (r) =>
            r.status === PaymentStatus.PENDING ||
            r.status === PaymentStatus.INITIATED,
        )
        .reduce((s, r) => s + (r._sum.amountPaise ?? 0), 0);

    const failedAmount =
      statusAgg
        .find((r) => r.status === PaymentStatus.FAILED)
        ?._sum.amountPaise ?? 0;

    const overdueAgg = await this.prisma.raw.invoice.aggregate({
      where: { tenantId, status: InvoiceStatus.OVERDUE },
      _sum: { totalPaise: true, paidPaise: true },
    });
    const overdueAmount =
      (overdueAgg._sum.totalPaise ?? 0) - (overdueAgg._sum.paidPaise ?? 0);

    const partialCount = await this.prisma.raw.invoice.count({
      where: { tenantId, status: InvoiceStatus.PARTIALLY_PAID },
    });

    return {
      success: true,
      data: {
        totalCollected,
        pendingAmount,
        failedAmount,
        overdueAmount: Math.max(0, overdueAmount),
        partialCount,
      },
    };
  }

  async expirePayment(paymentId: string, existingTx?: Tx) {
    const db = existingTx ?? this.prisma.raw;
    const current = await db.payment.findUnique({
      where: { id: paymentId },
    });
    if (!current) throw new NotFoundException('Payment not found');

    if (
      current.status !== PaymentStatus.PENDING &&
      current.status !== PaymentStatus.INITIATED
    ) {
      return { success: true, data: current, meta: { idempotent: true } };
    }

    const updated = await db.payment.update({
      where: { id: paymentId },
      data: { status: PaymentStatus.EXPIRED },
    });

    await this.audit.log({
      action: 'PAYMENT_EXPIRED',
      entityType: 'payment',
      entityId: paymentId,
      metadata: {
        providerPaymentId: current.providerPaymentId,
        amountPaise: current.amountPaise,
      } as Prisma.InputJsonValue,
    });

    return { success: true, data: updated };
  }

  async handleProviderSuccess(
    paymentId: string,
    opts: {
      providerPaymentId: string;
      providerOrderId?: string;
      providerEventId?: string;
      amountPaise?: number;
      rawPayloadHash?: string;
    },
    existingTx?: Tx,
  ) {
    const execute = async (tx: Tx) => {
      const current = await tx.payment.findUnique({ where: { id: paymentId } });
      if (!current) {
        throw new NotFoundException('Payment not found');
      }

      if (
        current.status === PaymentStatus.SUCCESS ||
        current.status === PaymentStatus.REFUNDED ||
        current.status === PaymentStatus.PARTIALLY_REFUNDED
      ) {
        return { payment: current, idempotent: true, invoice: null };
      }

      if (current.invoiceId) {
        const invoiceRows = await tx.$queryRaw<
          Array<{ id: string; total_paise: number; status: string }>
        >`
          SELECT id, total_paise, status
          FROM invoices
          WHERE id = ${current.invoiceId}
          FOR UPDATE
        `;
        if (invoiceRows.length > 0) {
          const invoiceRow = invoiceRows[0];
          const totalPaise = Number(invoiceRow.total_paise);
          const sumRows = await tx.$queryRaw<Array<{ sum: bigint | number }>>`
            SELECT COALESCE(SUM(amount_paise), 0) AS sum
            FROM payments
            WHERE invoice_id = ${current.invoiceId} AND status = 'SUCCESS' AND id != ${paymentId}
          `;
          const currentPaid = Number(sumRows[0]?.sum ?? 0);
          const remaining = totalPaise - currentPaid;
          if (remaining <= 0) {
            await tx.payment.update({
              where: { id: paymentId },
              data: {
                status: PaymentStatus.FAILED,
                notes: 'Payment rejected: invoice already fully paid',
              },
            });
            throw new BadRequestException('Invoice is already fully paid');
          }
        }
      }

      if (opts.providerEventId) {
        const existingTxn = await tx.paymentTransaction.findFirst({
          where: { providerEventId: opts.providerEventId },
        });
        if (!existingTxn) {
          await tx.paymentTransaction.create({
            data: {
              id: crypto.randomUUID(),
              tenantId: current.tenantId,
              paymentId,
              provider: current.provider ?? this.mapProviderName(this.provider.name),
              providerPaymentId: opts.providerPaymentId,
              providerOrderId: current.providerOrderId,
              providerEventId: opts.providerEventId,
              eventType: WebhookEventType.PAYMENT_SUCCESS,
              status: PaymentStatus.SUCCESS,
              amountPaise: opts.amountPaise ?? current.amountPaise,
              rawPayloadHash: opts.rawPayloadHash ?? null,
              verified: true,
            },
          });
        }
      } else {
        await tx.paymentTransaction.create({
          data: {
            id: crypto.randomUUID(),
            tenantId: current.tenantId,
            paymentId,
            provider: current.provider ?? this.mapProviderName(this.provider.name),
            providerPaymentId: opts.providerPaymentId,
            providerOrderId: current.providerOrderId,
            providerEventId: null,
            eventType: WebhookEventType.PAYMENT_SUCCESS,
            status: PaymentStatus.SUCCESS,
            amountPaise: opts.amountPaise ?? current.amountPaise,
            rawPayloadHash: opts.rawPayloadHash ?? null,
            verified: true,
          },
        });
      }

      const payment = await tx.payment.update({
        where: { id: paymentId },
        data: {
          status: PaymentStatus.SUCCESS,
          providerPaymentId: opts.providerPaymentId,
          providerEventId: opts.providerEventId ?? current.providerEventId,
          receivedAt: new Date(),
        },
      });

      if (this.outbox) {
        await this.outbox.recordEvent(tx, {
          eventType: 'payments.payment.verified',
          tenantId: payment.tenantId,
          aggregateId: payment.id,
          aggregateVersion: 1,
          payload: {
            paymentId: payment.id,
            invoiceId: payment.invoiceId,
            amount: payment.amountPaise,
            currency: 'INR',
            method: payment.method,
            status: 'SUCCESS',
            verifiedAt: payment.receivedAt || new Date(),
          },
        });
      }

      const invoice = current.invoiceId
        ? await this.allocateInvoicePayment(tx, current.invoiceId)
        : null;

      if (invoice) {
        const invWithStay = await tx.invoice.findUnique({
          where: { id: current.invoiceId! },
          select: { stay: { select: { propertyId: true } } },
        });

        const receiptNumber = await this.nextReceiptNumber(tx, current.tenantId);
        await tx.receipt.create({
          data: {
            id: crypto.randomUUID(),
            tenantId: current.tenantId,
            invoiceId: current.invoiceId,
            paymentId,
            residentId: current.residentId,
            propertyId: invWithStay?.stay?.propertyId ?? null,
            number: receiptNumber,
            amountPaise: payment.amountPaise,
            method: payment.method ?? PaymentMethod.ONLINE,
            paymentDate: new Date(),
          },
        });
      }

      return { payment, invoice, idempotent: false };
    };

    const result = existingTx
      ? await execute(existingTx)
      : await this.prisma.raw.$transaction(execute);

    if (!result.idempotent) {
      await this.audit.log({
        action: 'PAYMENT_SUCCEEDED',
        entityType: 'payment',
        entityId: paymentId,
        metadata: {
          providerPaymentId: opts.providerPaymentId,
          amountPaise: opts.amountPaise,
          invoiceStatus: result.invoice?.status ?? null,
        } as Prisma.InputJsonValue,
      });

      if (this.notifications) {
        try {
          await this.notifications.dispatch({
            tenantId: result.payment.tenantId,
            residentId: result.payment.residentId,
            type: 'PAYMENT_SUCCESS',
            idempotencyKey: `notif:pay:${result.payment.id}`,
            variables: {
              amount: (result.payment.amountPaise / 100).toFixed(2),
              transactionId: opts.providerPaymentId || result.payment.id,
            },
          });
          await this.notifications.dispatch({
            tenantId: result.payment.tenantId,
            residentId: result.payment.residentId,
            type: 'RECEIPT_AVAILABLE',
            idempotencyKey: `notif:rcpt:${result.payment.id}`,
            variables: {
              amount: (result.payment.amountPaise / 100).toFixed(2),
              receiptNumber: result.payment.id,
            },
          });
        } catch {
          // Non-blocking notification dispatch
        }
      }
    }

    return {
      success: true,
      data: this.scrubPayment(result.payment),
      meta: {
        idempotent: result.idempotent,
        invoiceStatus: result.invoice?.status ?? null,
      },
    };
  }

  async handleProviderFailure(
    paymentId: string,
    opts: {
      providerPaymentId: string;
      providerOrderId?: string;
      providerEventId?: string;
      failureReason?: string;
      rawPayloadHash?: string;
    },
    existingTx?: Tx,
  ) {
    const existing = await this.prisma.raw.payment.findUnique({
      where: { id: paymentId },
    });
    if (!existing) throw new NotFoundException('Payment not found');

    if (
      existing.status === PaymentStatus.SUCCESS ||
      existing.status === PaymentStatus.REFUNDED ||
      existing.status === PaymentStatus.PARTIALLY_REFUNDED ||
      existing.status === PaymentStatus.FAILED
    ) {
      return { success: true, data: existing, meta: { idempotent: true } };
    }

    const execute = async (tx: Tx) => {
      if (opts.providerEventId) {
        const existingTxn = await tx.paymentTransaction.findFirst({
          where: { providerEventId: opts.providerEventId },
        });
        if (!existingTxn) {
          await tx.paymentTransaction.create({
            data: {
              id: crypto.randomUUID(),
              tenantId: existing.tenantId,
              paymentId,
              provider: existing.provider ?? this.mapProviderName(this.provider.name),
              providerPaymentId: opts.providerPaymentId,
              providerOrderId: existing.providerOrderId,
              providerEventId: opts.providerEventId,
              eventType: WebhookEventType.PAYMENT_FAILED,
              status: PaymentStatus.FAILED,
              amountPaise: existing.amountPaise,
              rawPayloadHash: opts.rawPayloadHash ?? null,
              verified: true,
            },
          });
        }
      } else {
        await tx.paymentTransaction.create({
          data: {
            id: crypto.randomUUID(),
            tenantId: existing.tenantId,
            paymentId,
            provider: existing.provider ?? this.mapProviderName(this.provider.name),
            providerPaymentId: opts.providerPaymentId,
            providerOrderId: existing.providerOrderId,
            providerEventId: null,
            eventType: WebhookEventType.PAYMENT_FAILED,
            status: PaymentStatus.FAILED,
            amountPaise: existing.amountPaise,
            rawPayloadHash: opts.rawPayloadHash ?? null,
            verified: true,
          },
        });
      }

      return tx.payment.update({
        where: { id: paymentId },
        data: {
          status: PaymentStatus.FAILED,
          notes: opts.failureReason ?? existing.notes,
          providerPaymentId: opts.providerPaymentId,
          providerEventId: opts.providerEventId ?? existing.providerEventId,
        },
      });
    };

    const updated = existingTx
      ? await execute(existingTx)
      : await this.prisma.raw.$transaction(execute);

    await this.audit.log({
      action: 'PAYMENT_FAILED',
      entityType: 'payment',
      entityId: paymentId,
      metadata: {
        providerPaymentId: opts.providerPaymentId,
        failureReason: opts.failureReason ?? null,
      } as Prisma.InputJsonValue,
    });

    if (this.notifications && existing) {
      try {
        await this.notifications.dispatch({
          tenantId: existing.tenantId,
          residentId: existing.residentId,
          type: 'PAYMENT_FAILED',
          idempotencyKey: `notif:payfail:${paymentId}`,
          variables: {
            amount: (existing.amountPaise / 100).toFixed(2),
            reason: opts.failureReason || 'Payment processing failed',
          },
        });
      } catch {
        // Non-blocking notification dispatch
      }
    }

    return { success: true, data: this.scrubPayment(updated) };
  }

  async simulateStubOutcome(
    paymentId: string,
    userId: string,
    outcome: 'SUCCESS' | 'FAILED' | 'EXPIRED',
    failureReason?: string,
  ) {
    const payment = await this.prisma.raw.payment.findUnique({
      where: { id: paymentId },
      include: { resident: true },
    });
    if (!payment) throw new NotFoundException('Payment not found');

    if (payment.resident?.userId !== userId) {
      throw new ForbiddenException();
    }

    if (payment.provider !== DbPaymentProvider.STUB) {
      throw new BadRequestException('Simulation only supported for STUB provider');
    }

    if (!this.provider.simulateResult) {
      throw new BadRequestException('Provider does not support simulation');
    }

    if (!payment.providerPaymentId) {
      throw new BadRequestException('Payment has no provider payment id');
    }

    await this.provider.simulateResult(payment.providerPaymentId, outcome, failureReason);
    const refreshed = await this.provider.getPaymentStatus(payment.providerPaymentId);

    if (refreshed.status === 'SUCCESS') {
      return this.handleProviderSuccess(paymentId, {
        providerPaymentId: payment.providerPaymentId,
        providerEventId: refreshed.providerEventId,
        amountPaise: refreshed.amountPaise ?? payment.amountPaise,
      });
    }
    if (refreshed.status === 'FAILED') {
      return this.handleProviderFailure(paymentId, {
        providerPaymentId: payment.providerPaymentId,
        providerEventId: refreshed.providerEventId,
        failureReason: refreshed.failureReason ?? failureReason,
      });
    }
    return this.expirePayment(paymentId);
  }

  private mapProviderName(name: string): DbPaymentProvider {
    const upper = name.toUpperCase();
    if (upper === 'STUB') return DbPaymentProvider.STUB;
    if (upper === 'RAZORPAY') return DbPaymentProvider.RAZORPAY;
    if (upper === 'CASHFREE') return DbPaymentProvider.CASHFREE;
    if (upper === 'PHONEPE') return DbPaymentProvider.PHONEPE;
    if (upper === 'MANUAL') return DbPaymentProvider.MANUAL;
    return DbPaymentProvider.STUB;
  }

  private async nextReceiptNumber(tx: Tx, tenantId: string): Promise<string> {
    await tx.tenantReceiptSequence.upsert({
      where: { tenantId },
      create: { tenantId, nextValue: 1 },
      update: {},
    });
    const row = await tx.tenantReceiptSequence.update({
      where: { tenantId },
      data: { nextValue: { increment: 1 } },
    });
    const current = row.nextValue - 1;
    const yyyymm = new Date().toISOString().slice(0, 7).replace('-', '');
    return `RCPT-${yyyymm}-${String(current).padStart(5, '0')}`;
  }

  private scrubMetadata(obj: Record<string, unknown>): Record<string, unknown> {
    const result: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj)) {
      if (SECRET_KEY_RE.test(k)) continue;
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        result[k] = this.scrubMetadata(v as Record<string, unknown>);
      } else {
        result[k] = v;
      }
    }
    return result;
  }

  private scrubPayment<T extends { gatewayMetadata?: unknown }>(payment: T): T {
    const gm = payment.gatewayMetadata;
    if (gm && typeof gm === 'object' && !Array.isArray(gm)) {
      return {
        ...payment,
        gatewayMetadata: this.scrubMetadata(gm as Record<string, unknown>),
      };
    }
    return payment;
  }
}

export default PaymentsService;
