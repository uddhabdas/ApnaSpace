import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import {
  InvoiceStatus,
  Prisma,
  ResidentLifecycleStatus,
  StayStatus,
} from '@apnaspace/database';
import type {
  CancelInvoiceInput,
  CreateRentPlanInput,
  GenerateInvoiceInput,
  UpdateRentPlanInput,
  UpdateStayTermsInput,
} from '@apnaspace/validation';
import { getAppUrl } from '@apnaspace/config';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { OutboxService } from '../outbox/outbox.service';
import { pageMeta, skipTake } from '../common/pagination';
import { PrismaService } from '../prisma/prisma.service';
import { LifecycleService } from '../residents/lifecycle.service';
import { TenantContext } from '../tenant/tenant-context';
import {
  periodContaining,
  periodIdempotencyKey,
  prorateRentPaise,
} from './billing-period';

@Injectable()
export class BillingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly lifecycle: LifecycleService,
    @Optional() private readonly notifications?: NotificationsService,
    @Optional() private readonly outbox?: OutboxService,
  ) {}

  // —— Rent plans ——

  async listRentPlans() {
    const plans = await this.prisma.db.rentPlan.findMany({ orderBy: { createdAt: 'desc' } });
    return { success: true, data: plans };
  }

  async createRentPlan(input: CreateRentPlanInput) {
    const plan = await this.prisma.db.rentPlan.create({
      data: {
        tenantId: TenantContext.requireTenantId(),
        name: input.name,
        rentPaise: input.rentPaise,
        depositPaise: input.depositPaise,
        cycle: input.cycle ?? 'MONTHLY',
      },
    });
    await this.audit.log({
      action: 'RENT_PLAN_CREATED',
      entityType: 'rent_plan',
      entityId: plan.id,
      metadata: { name: plan.name, rentPaise: plan.rentPaise },
    });
    return { success: true, data: plan };
  }

  async updateRentPlan(id: string, input: UpdateRentPlanInput) {
    const existing = await this.prisma.db.rentPlan.findFirst({ where: { id } });
    if (!existing) throw new NotFoundException('Rent plan not found');
    const plan = await this.prisma.db.rentPlan.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.rentPaise !== undefined ? { rentPaise: input.rentPaise } : {}),
        ...(input.depositPaise !== undefined ? { depositPaise: input.depositPaise } : {}),
        ...(input.cycle !== undefined ? { cycle: input.cycle } : {}),
      },
    });
    await this.audit.log({
      action: 'RENT_PLAN_UPDATED',
      entityType: 'rent_plan',
      entityId: id,
      metadata: input as Prisma.InputJsonValue,
    });
    return { success: true, data: plan };
  }

  // —— Stay terms ——

  async updateStayTerms(stayId: string, input: UpdateStayTermsInput) {
    const stay = await this.requireStay(stayId);
    const issuedCount = await this.prisma.db.invoice.count({
      where: {
        stayId,
        status: { in: [InvoiceStatus.ISSUED, InvoiceStatus.PARTIALLY_PAID, InvoiceStatus.PAID, InvoiceStatus.OVERDUE] },
      },
    });
    if (issuedCount > 0 && (input.rentPaise !== undefined || input.depositPaise !== undefined)) {
      // Allow future-facing change on stay; never rewrite historical invoices.
      // Still allowed — stay current terms update; documented in audit.
    }

    if (input.rentPlanId) {
      const plan = await this.prisma.db.rentPlan.findFirst({ where: { id: input.rentPlanId } });
      if (!plan) throw new NotFoundException('Rent plan not found');
    }

    const updated = await this.prisma.db.stay.update({
      where: { id: stayId },
      data: {
        ...(input.rentPaise !== undefined ? { rentPaise: input.rentPaise } : {}),
        ...(input.depositPaise !== undefined ? { depositPaise: input.depositPaise } : {}),
        ...(input.rentPlanId !== undefined ? { rentPlanId: input.rentPlanId } : {}),
        ...(input.expectedCheckout !== undefined ? { expectedCheckout: input.expectedCheckout } : {}),
      },
    });

    await this.audit.log({
      action: 'STAY_TERMS_UPDATED',
      entityType: 'stay',
      entityId: stayId,
      metadata: {
        from: { rentPaise: stay.rentPaise, depositPaise: stay.depositPaise },
        to: input,
        issuedInvoiceCount: issuedCount,
      } as Prisma.InputJsonValue,
    });

    if (input.depositPaise !== undefined) {
      await this.ensureDeposit(stayId, input.depositPaise);
    }

    return { success: true, data: updated };
  }

  async getStay(stayId: string) {
    const stay = await this.prisma.db.stay.findFirst({
      where: { id: stayId },
      include: {
        rentPlan: true,
        deposits: true,
        invoices: { orderBy: { createdAt: 'desc' }, take: 20, include: { items: true } },
        resident: { include: { profile: true } },
        property: true,
        bed: { include: { room: true } },
      },
    });
    if (!stay) throw new NotFoundException('Stay not found');
    return { success: true, data: stay };
  }

  // —— Deposit ——

  async ensureDeposit(stayId: string, amountPaise?: number) {
    const stay = await this.requireStay(stayId);
    const amount = amountPaise ?? stay.depositPaise;
    const existing = await this.prisma.db.deposit.findFirst({ where: { stayId } });
    if (existing) {
      if (amount !== existing.amountPaise && existing.heldPaise === 0 && existing.refundedPaise === 0) {
        const updated = await this.prisma.db.deposit.update({
          where: { id: existing.id },
          data: { amountPaise: amount },
        });
        return { success: true, data: updated };
      }
      return { success: true, data: existing };
    }
    const deposit = await this.prisma.db.deposit.create({
      data: {
        tenantId: TenantContext.requireTenantId(),
        stayId,
        amountPaise: amount,
        heldPaise: 0,
        refundedPaise: 0,
      },
    });
    await this.audit.log({
      action: 'DEPOSIT_CREATED',
      entityType: 'deposit',
      entityId: deposit.id,
      metadata: { stayId, amountPaise: amount },
    });
    return { success: true, data: deposit };
  }

  async getDeposit(stayId: string) {
    await this.requireStay(stayId);
    const deposit = await this.prisma.db.deposit.findFirst({ where: { stayId } });
    if (!deposit) throw new NotFoundException('Deposit not found');
    return { success: true, data: deposit };
  }

  // —— Invoices ——

  async listInvoices(query: {
    page: number;
    limit: number;
    status?: string;
    stayId?: string;
    residentId?: string;
    search?: string;
  }) {
    const where: Prisma.InvoiceWhereInput = {
      ...(query.status ? { status: query.status as InvoiceStatus } : {}),
      ...(query.stayId ? { stayId: query.stayId } : {}),
      ...(query.residentId ? { stay: { residentId: query.residentId } } : {}),
      ...(query.search
        ? { number: { contains: query.search, mode: 'insensitive' } }
        : {}),
    };
    const [total, items] = await Promise.all([
      this.prisma.db.invoice.count({ where }),
      this.prisma.db.invoice.findMany({
        where,
        ...skipTake(query.page, query.limit),
        orderBy: { createdAt: 'desc' },
        include: {
          items: true,
          stay: { include: { resident: { include: { profile: true } } } },
        },
      }),
    ]);
    return { success: true, data: items, meta: pageMeta(total, query.page, query.limit) };
  }

  async getInvoice(id: string, viewer?: { id: string; role?: string }) {
    const invoice = await this.prisma.db.invoice.findFirst({
      where: { id },
      include: {
        items: true,
        stay: { include: { resident: true, property: true, bed: { include: { room: true } } } },
      },
    });
    if (!invoice) throw new NotFoundException('Invoice not found');
    if (viewer?.role === 'RESIDENT') {
      if (!invoice.stay || invoice.stay.resident.userId !== viewer.id) {
        throw new ForbiddenException();
      }
    }
    return { success: true, data: invoice };
  }

  async listMyInvoices(userId: string, query: { page: number; limit: number; status?: string }) {
    const resident = await this.prisma.db.resident.findFirst({ where: { userId } });
    if (!resident) throw new NotFoundException('Resident not found');
    return this.listInvoices({
      ...query,
      residentId: resident.id,
    });
  }

  async generateForStay(stayId: string, input: GenerateInvoiceInput) {
    const tenantId = TenantContext.requireTenantId();
    const stay = await this.requireStay(stayId);
    if (!stay.bedId && stay.status === StayStatus.DRAFT) {
      throw new BadRequestException('Stay has no bed allocation');
    }

    const settings = await this.prisma.raw.tenantSettings.findUnique({ where: { tenantId } });
    const billingDay = settings?.billingDay ?? 1;

    const occupyFrom =
      stay.checkInDate ??
      (await this.prisma.db.allocation.findFirst({
        where: { stayId, endsAt: null },
        orderBy: { startsAt: 'asc' },
      }))?.startsAt ??
      stay.createdAt;

    const asOf = input.asOf ?? occupyFrom;
    const period = periodContaining(asOf, billingDay);
    const key = periodIdempotencyKey(stayId, period.periodStart, period.periodEnd);

    const existing = await this.prisma.db.invoice.findFirst({
      where: {
        idempotencyKey: key,
        status: { not: InvoiceStatus.CANCELLED },
      },
      include: { items: true },
    });
    if (existing) {
      return {
        success: true,
        data: existing,
        meta: { created: false, message: 'Invoice already exists for this stay and period' },
      };
    }

    const prorate = input.prorate !== false;
    const includeDeposit = input.includeDeposit !== false;
    const isFirstInvoice =
      (await this.prisma.db.invoice.count({
        where: { stayId, status: { not: InvoiceStatus.CANCELLED } },
      })) === 0;

    let rentAmount = stay.rentPaise;
    let rentKind = 'RENT';
    let rentDescription = `Rent ${period.periodStart.toISOString().slice(0, 10)} – ${period.periodEnd.toISOString().slice(0, 10)}`;

    if (prorate) {
      const p = prorateRentPaise({
        rentPaise: stay.rentPaise,
        periodStart: period.periodStart,
        periodEnd: period.periodEnd,
        occupyFrom,
      });
      if (p.daysCharged < p.daysInPeriod) {
        rentAmount = p.amountPaise;
        rentKind = 'RENT_PRORATA';
        rentDescription = `Prorated rent (${p.daysCharged}/${p.daysInPeriod} days) ${period.periodStart.toISOString().slice(0, 10)} – ${period.periodEnd.toISOString().slice(0, 10)}`;
      }
    }

    const items: { description: string; amountPaise: number; kind: string }[] = [
      { description: rentDescription, amountPaise: rentAmount, kind: rentKind },
    ];

    if (includeDeposit && isFirstInvoice && stay.depositPaise > 0) {
      items.push({
        description: 'Security deposit',
        amountPaise: stay.depositPaise,
        kind: 'DEPOSIT',
      });
      await this.ensureDeposit(stayId, stay.depositPaise);
    }

    const totalPaise = items.reduce((s, i) => s + i.amountPaise, 0);

    try {
      const invoice = await this.prisma.raw.$transaction(async (tx) => {
        const number = await this.nextInvoiceNumber(tx, tenantId);
        const created = await tx.invoice.create({
          data: {
            tenantId,
            stayId,
            number,
            status: InvoiceStatus.DRAFT,
            periodStart: period.periodStart,
            periodEnd: period.periodEnd,
            dueDate: period.dueDate,
            totalPaise,
            paidPaise: 0,
            idempotencyKey: key,
            items: {
              create: items.map((i) => ({
                tenantId,
                description: i.description,
                amountPaise: i.amountPaise,
                kind: i.kind,
              })),
            },
          },
          include: { items: true },
        });
        return created;
      });

      await this.audit.log({
        action: 'INVOICE_GENERATED',
        entityType: 'invoice',
        entityId: invoice.id,
        metadata: { stayId, number: invoice.number, totalPaise, idempotencyKey: key },
      });

      return { success: true, data: invoice, meta: { created: true } };
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        const again = await this.prisma.db.invoice.findFirst({
          where: {
            idempotencyKey: key,
            status: { not: InvoiceStatus.CANCELLED },
          },
          include: { items: true },
        });
        if (again) {
          return {
            success: true,
            data: again,
            meta: { created: false, message: 'Invoice already exists for this stay and period' },
          };
        }
        throw new ConflictException('Invoice number or period conflict');
      }
      throw err;
    }
  }

  async issueInvoice(id: string) {
    const invoice = await this.prisma.db.invoice.findFirst({
      where: { id },
      include: { items: true, stay: { include: { resident: true } } },
    });
    if (!invoice) throw new NotFoundException('Invoice not found');
    if (invoice.status !== InvoiceStatus.DRAFT) {
      throw new BadRequestException(`Cannot issue invoice in status ${invoice.status}`);
    }
    if (invoice.items.length === 0) {
      throw new BadRequestException('Invoice has no line items');
    }

    const issuedAt = new Date();
    const updated = await this.prisma.raw.$transaction(async (tx) => {
      const inv = await tx.invoice.update({
        where: { id },
        data: {
          status: InvoiceStatus.ISSUED,
          issuedAt,
        },
        include: { items: true },
      });

      if (this.outbox) {
        await this.outbox.recordEvent(tx, {
          eventType: 'billing.invoice.issued',
          tenantId: invoice.tenantId,
          aggregateId: invoice.id,
          aggregateVersion: 1,
          occurredAt: issuedAt,
          payload: {
            invoiceId: invoice.id,
            stayId: invoice.stayId,
            residentId: invoice.stay?.residentId,
            totalAmount: invoice.totalPaise,
            taxAmount: 0,
            currency: 'INR',
            issuedAt: inv.issuedAt,
            dueAt: invoice.dueDate,
          },
        });
      }

      return inv;
    });

    await this.audit.log({
      action: 'INVOICE_ISSUED',
      entityType: 'invoice',
      entityId: id,
      metadata: { number: invoice.number, totalPaise: invoice.totalPaise },
    });

    if (invoice.stay?.residentId) {
      await this.maybeAdvanceToPaymentPending(invoice.stay.residentId);
    }

    if (this.notifications && invoice.stay?.residentId) {
      try {
        await this.notifications.dispatch({
          tenantId: invoice.tenantId,
          residentId: invoice.stay.residentId,
          type: 'INVOICE_GENERATED',
          idempotencyKey: `notif:inv:${invoice.id}:issued`,
          variables: {
            invoiceNumber: invoice.number,
            amount: (invoice.totalPaise / 100).toFixed(2),
            dueDate: invoice.dueDate ? invoice.dueDate.toISOString().split('T')[0] : 'Due on receipt',
            paymentUrl: `${getAppUrl()}/resident/payments`,
          },
        });
      } catch {
        // Non-blocking notification dispatch
      }
    }

    return { success: true, data: updated };
  }

  async cancelInvoice(id: string, input: CancelInvoiceInput) {
    const invoice = await this.prisma.db.invoice.findFirst({ where: { id } });
    if (!invoice) throw new NotFoundException('Invoice not found');
    if (invoice.status === InvoiceStatus.CANCELLED) {
      return { success: true, data: invoice };
    }
    if (invoice.status === InvoiceStatus.PAID || invoice.status === InvoiceStatus.PARTIALLY_PAID) {
      throw new BadRequestException('Cannot cancel a paid invoice');
    }
    if (invoice.paidPaise > 0) {
      throw new BadRequestException('Cannot cancel invoice with payments applied');
    }
    if (
      invoice.status !== InvoiceStatus.DRAFT &&
      invoice.status !== InvoiceStatus.ISSUED &&
      invoice.status !== InvoiceStatus.OVERDUE
    ) {
      throw new BadRequestException(`Cannot cancel invoice in status ${invoice.status}`);
    }

    const updated = await this.prisma.db.invoice.update({
      where: { id },
      data: {
        status: InvoiceStatus.CANCELLED,
        cancelledAt: new Date(),
        cancelReason: input.reason,
        // Free the period key so a new DRAFT can be generated for the same stay+period.
        idempotencyKey: null,
      },
      include: { items: true },
    });

    await this.audit.log({
      action: 'INVOICE_CANCELLED',
      entityType: 'invoice',
      entityId: id,
      metadata: { reason: input.reason ?? null, number: invoice.number },
    });

    return { success: true, data: updated };
  }

  /** Called by worker / admin — mark overdue ISSUED invoices. */
  async markOverdueInvoices(tenantId?: string) {
    const now = new Date();
    const where: Prisma.InvoiceWhereInput = {
      status: InvoiceStatus.ISSUED,
      dueDate: { lt: now },
      paidPaise: 0,
      ...(tenantId ? { tenantId } : {}),
    };
    // Worker uses raw without ALS — pass tenant filter when known
    const candidates = tenantId
      ? await this.prisma.raw.invoice.findMany({ where: { ...where, tenantId } })
      : await this.prisma.raw.invoice.findMany({
          where: { status: InvoiceStatus.ISSUED, dueDate: { lt: now }, paidPaise: 0 },
        });

    let count = 0;
    for (const inv of candidates) {
      await this.prisma.raw.invoice.update({
        where: { id: inv.id },
        data: { status: InvoiceStatus.OVERDUE },
      });
      await this.prisma.raw.auditLog.create({
        data: {
          tenantId: inv.tenantId,
          action: 'INVOICE_OVERDUE',
          entityType: 'invoice',
          entityId: inv.id,
          metadata: { number: inv.number },
        },
      });
      count += 1;
    }
    return { success: true, data: { marked: count } };
  }

  private async maybeAdvanceToPaymentPending(residentId: string) {
    const settings = await this.prisma.raw.tenantSettings.findUnique({
      where: { tenantId: TenantContext.requireTenantId() },
    });
    if (!settings?.paymentMandatoryBeforeCheckin) return;

    const resident = await this.prisma.db.resident.findFirst({ where: { id: residentId } });
    if (!resident) return;
    if (resident.lifecycleStatus !== ResidentLifecycleStatus.BED_ALLOCATED) return;

    try {
      await this.lifecycle.transition({
        residentId,
        from: ResidentLifecycleStatus.BED_ALLOCATED,
        to: ResidentLifecycleStatus.PAYMENT_PENDING,
      });
      await this.prisma.db.resident.update({
        where: { id: residentId },
        data: { lifecycleStatus: ResidentLifecycleStatus.PAYMENT_PENDING },
      });
    } catch {
      // agreement gate may sit between — extend lifecycle when agreement phase lands
    }
  }

  private async nextInvoiceNumber(
    tx: Prisma.TransactionClient,
    tenantId: string,
  ): Promise<string> {
    await tx.tenantInvoiceSequence.upsert({
      where: { tenantId },
      create: { tenantId, nextValue: 1 },
      update: {},
    });
    const row = await tx.tenantInvoiceSequence.update({
      where: { tenantId },
      data: { nextValue: { increment: 1 } },
    });
    const current = row.nextValue - 1;
    const yyyymm = new Date().toISOString().slice(0, 7).replace('-', '');
    return `INV-${yyyymm}-${String(current).padStart(5, '0')}`;
  }

  private async requireStay(stayId: string) {
    const stay = await this.prisma.db.stay.findFirst({ where: { id: stayId } });
    if (!stay) throw new NotFoundException('Stay not found');
    return stay;
  }
}
