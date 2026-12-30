import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { OutboxService } from '../outbox/outbox.service';
import { PAYMENT_PROVIDER, PaymentProvider } from '../payments/payment-provider';
import { CouponsService } from './coupons.service';
import { EntitlementsService } from './entitlements.service';

@Injectable()
export class SubscriptionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly coupons: CouponsService,
    private readonly entitlements: EntitlementsService,
    @Inject(PAYMENT_PROVIDER) private readonly paymentProvider: PaymentProvider,
    @Optional() private readonly outbox?: OutboxService,
  ) {}

  /**
   * Automatically provision an initial TRIAL subscription when a tenant is onboarded
   */
  async createInitialTrial(tenantId: string, planIdOrSlug?: string) {
    let plan = null;
    if (planIdOrSlug) {
      plan = await (this.prisma.raw as any).subscriptionPlan.findFirst({
        where: {
          OR: [{ id: planIdOrSlug }, { slug: planIdOrSlug }],
        },
      });
    }

    if (!plan) {
      plan = await (this.prisma.raw as any).subscriptionPlan.findFirst({
        where: { active: true },
        orderBy: { displayOrder: 'asc' },
      });
    }

    if (!plan) {
      // Fallback if no plans seeded yet
      plan = await (this.prisma.raw as any).subscriptionPlan.create({
        data: {
          name: 'Starter',
          slug: 'starter',
          monthlyPricePaise: 499900,
          yearlyPricePaise: 4999000,
          currency: 'INR',
          trialDays: 14,
          active: true,
        },
      });
    }

    const trialDays = plan.trialDays ?? 14;
    const now = new Date();
    const trialEnd = new Date(now.getTime() + trialDays * 24 * 60 * 60 * 1000);

    const subscription = await (this.prisma.raw as any).subscription.create({
      data: {
        tenantId,
        planId: plan.id,
        status: 'TRIAL',
        billingCycle: 'MONTHLY',
        currentPeriodStart: now,
        currentPeriodEnd: trialEnd,
        trialStart: now,
        trialEnd: trialEnd,
        autoRenew: true,
      },
      include: { plan: true },
    });

    await this.audit.log({
      action: 'SUBSCRIPTION_CREATED',
      entityType: 'Subscription',
      entityId: subscription.id,
      tenantId,
      metadata: { plan: plan.slug, status: 'TRIAL', trialDays },
    });

    // Non-blocking notification dispatch
    try {
      const ownerUser = await this.getTenantOwnerUser(tenantId);
      if (ownerUser?.mobile || ownerUser?.email) {
        await this.notifications.dispatch({
          tenantId,
          type: 'SUBSCRIPTION_TRIAL_STARTED' as any,
          recipient: ownerUser.mobile || ownerUser.email,
          templateVars: {
            name: ownerUser.fullName || 'Partner',
            planName: plan.name,
            trialDays,
            trialEndDate: trialEnd.toLocaleDateString('en-IN'),
          },
          idempotencyKey: `sub:trial:start:${subscription.id}`,
        });
      }
    } catch {
      // Notifications are strictly non-blocking
    }

    return subscription;
  }

  /**
   * Get active subscription and billing details for a tenant
   */
  async getTenantSubscription(tenantId: string) {
    const sub = await (this.prisma.raw as any).subscription.findFirst({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      include: {
        plan: {
          include: { entitlements: true },
        },
        invoices: {
          orderBy: { issueDate: 'desc' },
          take: 5,
        },
      },
    });

    if (!sub) {
      // Auto-provision trial if missing
      return this.createInitialTrial(tenantId);
    }

    const usage = await this.entitlements.getTenantUsage(tenantId);
    const unpaidInvoice = await (this.prisma.raw as any).subscriptionInvoice.findFirst({
      where: {
        tenantId,
        status: { in: ['ISSUED', 'OVERDUE'] },
      },
      orderBy: { issueDate: 'desc' },
    });

    return {
      ...sub,
      usage,
      pendingInvoice: unpaidInvoice ?? null,
    };
  }

  /**
   * Generate an immutable subscription invoice
   */
  async generateInvoice(params: {
    subscriptionId: string;
    couponCode?: string;
    targetPlanId?: string;
    billingCycle?: 'MONTHLY' | 'YEARLY';
    reason?: string;
  }) {
    const sub = await (this.prisma.raw as any).subscription.findUnique({
      where: { id: params.subscriptionId },
      include: { plan: true, tenant: true },
    });
    if (!sub) throw new NotFoundException('Subscription not found');

    const plan = params.targetPlanId
      ? await (this.prisma.raw as any).subscriptionPlan.findUnique({ where: { id: params.targetPlanId } })
      : sub.plan;
    if (!plan) throw new NotFoundException('Plan not found');

    const cycle = params.billingCycle || sub.billingCycle || 'MONTHLY';
    const subtotalPaise = cycle === 'YEARLY' ? plan.yearlyPricePaise : plan.monthlyPricePaise;

    let discountPaise = 0;
    let validCoupon: any = null;
    if (params.couponCode) {
      const cRes = await this.coupons.validateCoupon(params.couponCode, plan.id, sub.tenantId);
      if (cRes.valid && cRes.coupon) {
        validCoupon = cRes.coupon;
        discountPaise = this.coupons.calculateDiscount(cRes.coupon, subtotalPaise);
      }
    }

    const totalPaise = Math.max(0, subtotalPaise - discountPaise);
    const balancePaise = totalPaise;

    // Generate sequential invoice number APN-SUB-YYYYMM-XXXXX
    const invoiceNumber = await this.generateNextInvoiceNumber();

    const now = new Date();
    const dueDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000); // 7 days payment window

    const invoice = await (this.prisma.raw as any).subscriptionInvoice.create({
      data: {
        invoiceNumber,
        tenantId: sub.tenantId,
        subscriptionId: sub.id,
        planId: plan.id,
        billingCycle: cycle,
        subtotalPaise,
        discountPaise,
        taxPaise: 0,
        totalPaise,
        amountPaidPaise: 0,
        balancePaise,
        issueDate: now,
        dueDate,
        status: 'ISSUED',
        couponCode: validCoupon?.code ?? null,
        metadata: { reason: params.reason || 'SUBSCRIPTION_RENEWAL' },
      },
      include: { plan: true },
    });

    await this.audit.log({
      action: 'SUBSCRIPTION_INVOICE_GENERATED',
      entityType: 'SubscriptionInvoice',
      entityId: invoice.id,
      tenantId: sub.tenantId,
      metadata: { invoiceNumber, totalPaise, plan: plan.name },
    });

    try {
      const ownerUser = await this.getTenantOwnerUser(sub.tenantId);
      if (ownerUser?.mobile || ownerUser?.email) {
        await this.notifications.dispatch({
          tenantId: sub.tenantId,
          type: 'SUBSCRIPTION_INVOICE_GENERATED' as any,
          recipient: ownerUser.mobile || ownerUser.email,
          templateVars: {
            name: ownerUser.fullName || 'Partner',
            invoiceNumber,
            amount: `₹${(totalPaise / 100).toLocaleString('en-IN')}`,
            dueDate: dueDate.toLocaleDateString('en-IN'),
          },
          idempotencyKey: `sub:inv:${invoice.id}`,
        });
      }
    } catch {
      // non-blocking
    }

    return invoice;
  }

  /**
   * Initiate payment for a subscription invoice
   */
  async initiatePayment(tenantId: string, invoiceId: string, paymentMethod = 'ONLINE') {
    const invoice = await (this.prisma.raw as any).subscriptionInvoice.findFirst({
      where: { id: invoiceId, tenantId },
      include: { plan: true, subscription: true },
    });
    if (!invoice) throw new NotFoundException('Subscription invoice not found');

    if (invoice.status === 'PAID') {
      throw new BadRequestException('Invoice has already been paid');
    }

    const dateStr = new Date().toISOString().slice(0, 7).replace('-', '');
    const count = await (this.prisma.raw as any).subscriptionPayment.count({
      where: { paymentNumber: { startsWith: `APN-PAY-${dateStr}-` } },
    });
    const seq = String(count + 1).padStart(5, '0');
    const paymentNumber = `APN-PAY-${dateStr}-${seq}`;
    const idempotencyKey = `subpay:${invoice.id}:${Date.now()}`;

    // 1. Create SubscriptionPayment in DB (PENDING)
    const payment = await (this.prisma.raw as any).subscriptionPayment.create({
      data: {
        paymentNumber,
        tenantId,
        subscriptionId: invoice.subscriptionId,
        invoiceId: invoice.id,
        amountPaise: invoice.balancePaise,
        currency: 'INR',
        status: 'PENDING',
        paymentMethod: paymentMethod as any,
        provider: 'STUB',
        idempotencyKey,
      },
    });

    // 2. Delegate to PaymentProvider
    const providerResult = await this.paymentProvider.createPayment({
      tenantId,
      paymentId: payment.id,
      amountPaise: payment.amountPaise,
      currency: payment.currency,
      invoiceNumber: invoice.invoiceNumber,
      description: `ApnaSpace ${invoice.plan.name} Subscription`,
      metadata: { subscriptionId: invoice.subscriptionId, invoiceId: invoice.id },
    });

    // 3. Update payment with provider references
    const updated = await (this.prisma.raw as any).subscriptionPayment.update({
      where: { id: payment.id },
      data: {
        providerPaymentId: providerResult.providerPaymentId,
        providerOrderId: providerResult.providerOrderId,
      },
    });

    await this.audit.log({
      action: 'SUBSCRIPTION_PAYMENT_CREATED',
      entityType: 'SubscriptionPayment',
      entityId: payment.id,
      tenantId,
      metadata: { paymentNumber, amountPaise: payment.amountPaise },
    });

    return {
      payment: updated,
      gateway: providerResult,
    };
  }

  /**
   * Verify and apply payment completion (from stub simulate, verify endpoint, or webhook)
   */
  async verifyAndApplyPayment(params: {
    providerPaymentId: string;
    providerSignature?: string;
    outcome?: 'SUCCESS' | 'FAILED';
    failureReason?: string;
    actorUserId?: string;
  }) {
    const payment = await (this.prisma.raw as any).subscriptionPayment.findUnique({
      where: { providerPaymentId: params.providerPaymentId },
      include: {
        invoice: { include: { plan: true } },
        subscription: true,
      },
    });

    if (!payment) throw new NotFoundException('Subscription payment session not found');

    if (payment.status === 'SUCCESS') {
      return { success: true, message: 'Payment already applied', payment };
    }

    const outcome = params.outcome ?? 'SUCCESS';
    const isProdOrLive =
      process.env.NODE_ENV === 'production' ||
      (process.env.PAYMENT_PROVIDER ?? 'stub').toLowerCase() !== 'stub';

    if (isProdOrLive && outcome === 'SUCCESS') {
      if (!params.providerSignature) {
        throw new BadRequestException('Missing providerSignature for payment verification');
      }
      const expectedSecret = process.env.PAYMENT_PROVIDER_SECRET || process.env.PAYMENT_WEBHOOK_SECRET || '';
      if (expectedSecret && payment.providerOrderId) {
        const expectedSig = require('crypto')
          .createHmac('sha256', expectedSecret)
          .update(`${payment.providerOrderId}|${params.providerPaymentId}`)
          .digest('hex');
        if (params.providerSignature !== expectedSig) {
          throw new BadRequestException('Invalid payment signature');
        }
      }
    }

    if (outcome === 'FAILED') {
      const failed = await (this.prisma.raw as any).subscriptionPayment.update({
        where: { id: payment.id },
        data: {
          status: 'FAILED',
          failureReason: params.failureReason || 'Payment declined by gateway',
        },
      });

      await this.audit.log({
        action: 'SUBSCRIPTION_PAYMENT_FAILED',
        entityType: 'SubscriptionPayment',
        entityId: payment.id,
        tenantId: payment.tenantId,
        metadata: { failureReason: failed.failureReason },
      });

      return { success: false, payment: failed };
    }

    // ATOMIC SUCCESS TRANSACTION
    const result = await this.prisma.raw.$transaction(async (tx: any) => {
      // 1. Mark Payment SUCCESS
      const paidPayment = await tx.subscriptionPayment.update({
        where: { id: payment.id },
        data: {
          status: 'SUCCESS',
          paidAt: new Date(),
          providerSignature: params.providerSignature,
        },
      });

      // 2. Mark Invoice PAID
      const paidInvoice = await tx.subscriptionInvoice.update({
        where: { id: payment.invoiceId },
        data: {
          status: 'PAID',
          amountPaidPaise: payment.invoice.totalPaise,
          balancePaise: 0,
        },
      });

      // 3. Advance Subscription Period and set ACTIVE
      const currentEnd = new Date(payment.subscription.currentPeriodEnd);
      const now = new Date();
      const newPeriodStart = currentEnd > now ? currentEnd : now;
      const cycle = payment.invoice.billingCycle || 'MONTHLY';
      const durationMs =
        cycle === 'YEARLY'
          ? 365 * 24 * 60 * 60 * 1000
          : 30 * 24 * 60 * 60 * 1000;
      const newPeriodEnd = new Date(newPeriodStart.getTime() + durationMs);

      const activeSub = await tx.subscription.update({
        where: { id: payment.subscriptionId },
        data: {
          status: 'ACTIVE',
          planId: payment.invoice.planId,
          billingCycle: cycle,
          currentPeriodStart: newPeriodStart,
          currentPeriodEnd: newPeriodEnd,
          gracePeriodEnd: null,
          cancelledAt: null,
        },
      });

      // 4. Record Coupon Redemption if coupon was applied
      if (payment.invoice.couponCode && payment.invoice.discountPaise > 0) {
        const coupon = await tx.coupon.findUnique({
          where: { code: payment.invoice.couponCode },
        });
        if (coupon) {
          await tx.coupon.update({
            where: { id: coupon.id },
            data: { currentRedemptions: { increment: 1 } },
          });
          await tx.couponRedemption.create({
            data: {
              couponId: coupon.id,
              tenantId: payment.tenantId,
              subscriptionId: payment.subscriptionId,
              invoiceId: payment.invoiceId,
              discountPaise: payment.invoice.discountPaise,
            },
          });
        }
      }

      if (this.outbox) {
        await this.outbox.recordEvent(tx, {
          eventType: 'platform.subscription.payment',
          tenantId: payment.tenantId,
          aggregateId: paidPayment.id,
          payload: {
            paymentId: paidPayment.id,
            planId: payment.invoice.planId,
            amount: paidPayment.amountPaise,
            currency: paidPayment.currency || 'INR',
            verifiedAt: (paidPayment.paidAt ?? new Date()).toISOString(),
          },
        });
      }

      return { payment: paidPayment, invoice: paidInvoice, subscription: activeSub };
    });

    await this.audit.log({
      action: 'SUBSCRIPTION_PAYMENT_SUCCEEDED',
      entityType: 'SubscriptionPayment',
      entityId: payment.id,
      tenantId: payment.tenantId,
      metadata: {
        paymentNumber: payment.paymentNumber,
        amountPaise: payment.amountPaise,
        invoiceNumber: payment.invoice.invoiceNumber,
      },
    });

    try {
      const ownerUser = await this.getTenantOwnerUser(payment.tenantId);
      if (ownerUser?.mobile || ownerUser?.email) {
        await this.notifications.dispatch({
          tenantId: payment.tenantId,
          type: 'SUBSCRIPTION_PAYMENT_SUCCESS' as any,
          recipient: ownerUser.mobile || ownerUser.email,
          templateVars: {
            name: ownerUser.fullName || 'Partner',
            amount: `₹${(payment.amountPaise / 100).toLocaleString('en-IN')}`,
            paymentNumber: payment.paymentNumber,
            planName: payment.invoice.plan.name,
          },
          idempotencyKey: `sub:pay:succ:${payment.id}`,
        });
      }
    } catch {
      // non-blocking
    }

    return { success: true, ...result };
  }

  /**
   * Plan Upgrade Flow
   */
  async handleUpgrade(tenantId: string, targetPlanId: string, couponCode?: string, billingCycle?: 'MONTHLY' | 'YEARLY') {
    const sub = await (this.prisma.raw as any).subscription.findFirst({
      where: { tenantId },
      include: { plan: true },
    });
    if (!sub) throw new NotFoundException('Subscription not found');

    const targetPlan = await (this.prisma.raw as any).subscriptionPlan.findUnique({
      where: { id: targetPlanId },
    });
    if (!targetPlan || !targetPlan.active) {
      throw new BadRequestException('Target plan is not active or available');
    }

    if (sub.planId === targetPlan.id && sub.status === 'ACTIVE') {
      throw new BadRequestException('You are already subscribed to this plan');
    }

    // Generate immediate invoice for upgrade
    const invoice = await this.generateInvoice({
      subscriptionId: sub.id,
      targetPlanId: targetPlan.id,
      billingCycle: billingCycle || sub.billingCycle,
      couponCode,
      reason: `UPGRADE_TO_${targetPlan.slug.toUpperCase()}`,
    });

    await this.audit.log({
      action: 'PLAN_UPGRADED',
      entityType: 'Subscription',
      entityId: sub.id,
      tenantId,
      metadata: { from: sub.plan.slug, to: targetPlan.slug },
    });

    return {
      message: `Upgrade initiated to ${targetPlan.name}. Please complete payment for the upgrade invoice.`,
      invoice,
    };
  }

  /**
   * Plan Downgrade Flow (with Usage Check)
   */
  async handleDowngrade(tenantId: string, targetPlanId: string) {
    const sub = await (this.prisma.raw as any).subscription.findFirst({
      where: { tenantId },
      include: { plan: true },
    });
    if (!sub) throw new NotFoundException('Subscription not found');

    const targetPlan = await (this.prisma.raw as any).subscriptionPlan.findUnique({
      where: { id: targetPlanId },
      include: { entitlements: true },
    });
    if (!targetPlan) throw new NotFoundException('Target plan not found');

    // ENFORCE USAGE LIMITS BEFORE ALLOWING DOWNGRADE
    const currentUsage = await this.entitlements.getTenantUsage(tenantId);

    const getTargetLimit = (key: string): number | null => {
      const ent = targetPlan.entitlements.find((e: any) => e.featureKey === key);
      return ent && typeof ent.intValue === 'number' ? ent.intValue : null;
    };

    const targetBedLimit = getTargetLimit('MAX_BEDS');
    if (targetBedLimit !== null && currentUsage.beds.current > targetBedLimit) {
      throw new ForbiddenException({
        code: 'PLAN_LIMIT_REACHED',
        message: `Cannot downgrade to ${targetPlan.name}. Current bed count (${currentUsage.beds.current}) exceeds target plan limit of ${targetBedLimit} beds. Please delete or unallocate beds before downgrading.`,
        feature: 'MAX_BEDS',
        limit: targetBedLimit,
        current: currentUsage.beds.current,
      });
    }

    const targetPropLimit = getTargetLimit('MAX_PROPERTIES');
    if (targetPropLimit !== null && currentUsage.properties.current > targetPropLimit) {
      throw new ForbiddenException({
        code: 'PLAN_LIMIT_REACHED',
        message: `Cannot downgrade to ${targetPlan.name}. Current property count (${currentUsage.properties.current}) exceeds target plan limit of ${targetPropLimit} properties.`,
        feature: 'MAX_PROPERTIES',
        limit: targetPropLimit,
        current: currentUsage.properties.current,
      });
    }

    // Schedule downgrade at end of current period
    const updated = await (this.prisma.raw as any).subscription.update({
      where: { id: sub.id },
      data: {
        metadata: {
          ...(sub.metadata || {}),
          scheduledDowngradePlanId: targetPlan.id,
          downgradeRequestedAt: new Date(),
        },
      },
    });

    await this.audit.log({
      action: 'PLAN_DOWNGRADED',
      entityType: 'Subscription',
      entityId: sub.id,
      tenantId,
      metadata: { from: sub.plan.slug, target: targetPlan.slug },
    });

    return {
      success: true,
      message: `Downgrade to ${targetPlan.name} scheduled for your next billing date (${new Date(sub.currentPeriodEnd).toLocaleDateString('en-IN')}).`,
      subscription: updated,
    };
  }

  /**
   * Cancel subscription auto-renewal
   */
  async cancelSubscription(tenantId: string, reason?: string) {
    const sub = await (this.prisma.raw as any).subscription.findFirst({
      where: { tenantId },
    });
    if (!sub) throw new NotFoundException('Subscription not found');

    const updated = await (this.prisma.raw as any).subscription.update({
      where: { id: sub.id },
      data: {
        autoRenew: false,
        cancelledAt: new Date(),
        cancellationReason: reason || 'Cancelled by tenant owner',
      },
    });

    await this.audit.log({
      action: 'SUBSCRIPTION_CANCELLED',
      entityType: 'Subscription',
      entityId: sub.id,
      tenantId,
      metadata: { reason },
    });

    return updated;
  }

  /**
   * Super Admin: Manual subscription extension
   */
  async manualExtendSubscription(subscriptionId: string, days: number, reason?: string, actorUserId?: string) {
    const sub = await (this.prisma.raw as any).subscription.findUnique({
      where: { id: subscriptionId },
    });
    if (!sub) throw new NotFoundException('Subscription not found');

    const currentEnd = new Date(sub.currentPeriodEnd);
    const newEnd = new Date(currentEnd.getTime() + days * 24 * 60 * 60 * 1000);

    const updated = await (this.prisma.raw as any).subscription.update({
      where: { id: subscriptionId },
      data: {
        currentPeriodEnd: newEnd,
        status: 'ACTIVE',
        gracePeriodEnd: null,
      },
    });

    await this.audit.log({
      action: 'SUBSCRIPTION_MANUALLY_EXTENDED',
      entityType: 'Subscription',
      entityId: sub.id,
      tenantId: sub.tenantId,
      metadata: { daysAdded: days, newEnd, reason, actorUserId },
    });

    return updated;
  }

  /**
   * Super Admin: Manual status change (Suspend / Reactivate)
   */
  async manualStatusChange(subscriptionId: string, status: string, reason?: string, actorUserId?: string) {
    const sub = await (this.prisma.raw as any).subscription.findUnique({
      where: { id: subscriptionId },
    });
    if (!sub) throw new NotFoundException('Subscription not found');

    const updated = await (this.prisma.raw as any).subscription.update({
      where: { id: subscriptionId },
      data: {
        status,
        ...(status === 'CANCELLED' ? { cancelledAt: new Date(), cancellationReason: reason } : {}),
      },
    });

    const action =
      status === 'SUSPENDED'
        ? 'SUBSCRIPTION_SUSPENDED'
        : status === 'ACTIVE'
        ? 'SUBSCRIPTION_REACTIVATED'
        : 'SUBSCRIPTION_STATUS_CHANGED';

    await this.audit.log({
      action,
      entityType: 'Subscription',
      entityId: sub.id,
      tenantId: sub.tenantId,
      metadata: { from: sub.status, to: status, reason, actorUserId },
    });

    return updated;
  }

  /**
   * Commercial Analytics: Platform Revenue & MRR
   */
  async getRevenueMetrics() {
    const [payments, subs, invoices] = await Promise.all([
      (this.prisma.raw as any).subscriptionPayment.findMany({
        where: { status: 'SUCCESS' },
        include: {
          tenant: { select: { id: true, name: true, slug: true } },
          invoice: { include: { plan: true } },
        },
        orderBy: { paidAt: 'desc' },
      }),
      (this.prisma.raw as any).subscription.findMany({
        include: { plan: true },
      }),
      (this.prisma.raw as any).subscriptionInvoice.findMany({
        where: { status: { in: ['ISSUED', 'OVERDUE'] } },
        include: {
          tenant: { select: { id: true, name: true, slug: true } },
          plan: true,
        },
      }),
    ]);

    let totalRevenuePaise = 0;
    const pgRevenueMap = new Map<string, { tenantId: string; name: string; slug: string; revenuePaise: number }>();
    const planRevenueMap = new Map<string, { planName: string; revenuePaise: number; count: number }>();

    for (const p of payments) {
      totalRevenuePaise += p.amountPaise;

      // Group by PG
      const existingPg = pgRevenueMap.get(p.tenantId) || {
        tenantId: p.tenantId,
        name: p.tenant.name,
        slug: p.tenant.slug,
        revenuePaise: 0,
      };
      existingPg.revenuePaise += p.amountPaise;
      pgRevenueMap.set(p.tenantId, existingPg);

      // Group by Plan
      const planName = p.invoice?.plan?.name || 'Standard';
      const existingPlan = planRevenueMap.get(planName) || {
        planName,
        revenuePaise: 0,
        count: 0,
      };
      existingPlan.revenuePaise += p.amountPaise;
      existingPlan.count++;
      planRevenueMap.set(planName, existingPlan);
    }

    // Calculate MRR from active and trial subscriptions
    let mrrPaise = 0;
    let activeSubs = 0;
    let trialSubs = 0;
    let pastDueSubs = 0;
    let graceSubs = 0;
    let suspendedSubs = 0;

    for (const s of subs) {
      if (s.status === 'ACTIVE') {
        activeSubs++;
        const monthly = s.billingCycle === 'YEARLY' ? Math.round(s.plan.yearlyPricePaise / 12) : s.plan.monthlyPricePaise;
        mrrPaise += monthly;
      } else if (s.status === 'TRIAL') {
        trialSubs++;
      } else if (s.status === 'PAST_DUE') {
        pastDueSubs++;
      } else if (s.status === 'GRACE_PERIOD') {
        graceSubs++;
      } else if (s.status === 'SUSPENDED') {
        suspendedSubs++;
      }
    }

    let pendingOwnerDuesPaise = 0;
    for (const inv of invoices) {
      pendingOwnerDuesPaise += inv.balancePaise;
    }

    return {
      totalRevenuePaise,
      mrrPaise,
      arrPaise: mrrPaise * 12,
      pendingOwnerDuesPaise,
      subscriptionCounts: {
        total: subs.length,
        active: activeSubs,
        trial: trialSubs,
        pastDue: pastDueSubs,
        gracePeriod: graceSubs,
        suspended: suspendedSubs,
      },
      revenueByPg: Array.from(pgRevenueMap.values()).sort((a, b) => b.revenuePaise - a.revenuePaise),
      revenueByPlan: Array.from(planRevenueMap.values()),
      recentTransactions: payments.slice(0, 10).map((p: any) => ({
        id: p.id,
        paymentNumber: p.paymentNumber,
        tenantName: p.tenant.name,
        amountPaise: p.amountPaise,
        planName: p.invoice?.plan?.name,
        paidAt: p.paidAt,
      })),
    };
  }

  /**
   * Super Admin: Pending Owner Payments Drill-down
   */
  async getPendingOwnerPayments() {
    const now = new Date();
    const invoices = await (this.prisma.raw as any).subscriptionInvoice.findMany({
      where: {
        status: { in: ['ISSUED', 'OVERDUE'] },
      },
      include: {
        tenant: {
          select: {
            id: true,
            name: true,
            slug: true,
            memberships: {
              where: { role: 'PG_OWNER' },
              include: { user: true },
              take: 1,
            },
          },
        },
        plan: true,
      },
      orderBy: { dueDate: 'asc' },
    });

    return invoices.map((inv: any) => {
      const owner = inv.tenant.memberships[0]?.user;
      const daysOverdue = Math.max(0, Math.floor((now.getTime() - new Date(inv.dueDate).getTime()) / (1000 * 60 * 60 * 24)));
      return {
        id: inv.id,
        invoiceNumber: inv.invoiceNumber,
        tenantId: inv.tenantId,
        tenantName: inv.tenant.name,
        tenantSlug: inv.tenant.slug,
        ownerName: owner?.fullName || 'Owner',
        ownerEmail: owner?.email,
        ownerMobile: owner?.mobile,
        planName: inv.plan.name,
        amountPaise: inv.balancePaise,
        issueDate: inv.issueDate,
        dueDate: inv.dueDate,
        daysOverdue,
        status: inv.status,
      };
    });
  }

  /**
   * Automated Subscription Lifecycle Sweep
   * Handles:
   * 1. Expiring trials -> EXPIRED
   * 2. Active subscriptions ending soon -> Generate Renewal Invoice
   * 3. Active subscriptions past period end with unpaid invoices -> PAST_DUE & start Grace Period
   * 4. Past due in grace window -> GRACE_PERIOD
   * 5. Expired grace period -> SUSPENDED
   */
  async runLifecycleSweep() {
    const now = new Date();
    const results = {
      trialsExpired: 0,
      trialWarnings: 0,
      renewalInvoicesGenerated: 0,
      movedPastDue: 0,
      movedGracePeriod: 0,
      suspended: 0,
    };

    // 1. Trial Expiry & Warning
    const trials = await (this.prisma.raw as any).subscription.findMany({
      where: { status: 'TRIAL' },
      include: { plan: true },
    });

    for (const sub of trials) {
      if (sub.trialEnd && new Date(sub.trialEnd) <= now) {
        await (this.prisma.raw as any).subscription.update({
          where: { id: sub.id },
          data: { status: 'EXPIRED' },
        });
        await this.audit.log({
          action: 'SUBSCRIPTION_TRIAL_EXPIRED',
          entityType: 'Subscription',
          entityId: sub.id,
          tenantId: sub.tenantId,
          metadata: { planId: sub.planId, trialEnd: sub.trialEnd },
        });
        results.trialsExpired++;
      } else if (sub.trialEnd) {
        const msLeft = new Date(sub.trialEnd).getTime() - now.getTime();
        const daysLeft = Math.ceil(msLeft / (1000 * 60 * 60 * 24));
        if (daysLeft <= 3 && daysLeft > 0) {
          try {
            const owner = await this.getTenantOwnerUser(sub.tenantId);
            if (owner?.mobile || owner?.email) {
              await this.notifications.dispatch({
                tenantId: sub.tenantId,
                type: 'SUBSCRIPTION_TRIAL_EXPIRING' as any,
                recipient: owner.mobile || owner.email,
                templateVars: {
                  ownerName: owner.fullName || 'Partner',
                  planName: sub.plan.name,
                  daysLeft,
                  trialEndsAt: new Date(sub.trialEnd).toLocaleDateString('en-IN'),
                },
                idempotencyKey: `sub:trial-warn:${sub.id}:${daysLeft}d`,
              });
              results.trialWarnings++;
            }
          } catch {
            // non-blocking
          }
        }
      }
    }

    // 2. Active Subscriptions nearing period end -> Renewal Invoicing
    const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
    const renewingSubs = await (this.prisma.raw as any).subscription.findMany({
      where: {
        status: 'ACTIVE',
        currentPeriodEnd: { lte: threeDaysFromNow },
      },
      include: {
        plan: true,
        invoices: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    for (const sub of renewingSubs) {
      const latestInvoice = sub.invoices[0];
      // Check if an invoice was already issued for this upcoming cycle
      const latestPeriodStart = latestInvoice?.metadata?.periodStart
        ? new Date(latestInvoice.metadata.periodStart)
        : latestInvoice?.dueDate
          ? new Date(latestInvoice.dueDate)
          : null;
      const alreadyInvoiced =
        latestPeriodStart !== null && latestPeriodStart >= new Date(sub.currentPeriodEnd);
      if (!alreadyInvoiced) {
        try {
          const invPeriodStart = new Date(sub.currentPeriodEnd);
          const invPeriodEnd = new Date(invPeriodStart);
          if (sub.billingCycle === 'YEARLY') {
            invPeriodEnd.setFullYear(invPeriodEnd.getFullYear() + 1);
          } else {
            invPeriodEnd.setMonth(invPeriodEnd.getMonth() + 1);
          }

          const basePaise =
            sub.billingCycle === 'YEARLY' ? sub.plan.yearlyPricePaise : sub.plan.monthlyPricePaise;
          const taxPaise = Math.round(basePaise * 0.18);
          const totalPaise = basePaise + taxPaise;

          const invNumber = await this.generateNextInvoiceNumber();
          const inv = await (this.prisma.raw as any).subscriptionInvoice.create({
            data: {
              invoiceNumber: invNumber,
              tenantId: sub.tenantId,
              subscriptionId: sub.id,
              planId: sub.planId,
              billingCycle: sub.billingCycle,
              subtotalPaise: basePaise,
              discountPaise: 0,
              taxPaise,
              totalPaise,
              balancePaise: totalPaise,
              status: 'ISSUED',
              issueDate: now,
              dueDate: invPeriodStart,
              metadata: {
                periodStart: invPeriodStart.toISOString(),
                periodEnd: invPeriodEnd.toISOString(),
              },
            },
          });

          await this.audit.log({
            action: 'SUBSCRIPTION_RENEWAL_INVOICE_GENERATED',
            entityType: 'SubscriptionInvoice',
            entityId: inv.id,
            tenantId: sub.tenantId,
            metadata: { invoiceNumber: invNumber, totalPaise },
          });

          results.renewalInvoicesGenerated++;

          const owner = await this.getTenantOwnerUser(sub.tenantId);
          if (owner?.mobile || owner?.email) {
            await this.notifications.dispatch({
              tenantId: sub.tenantId,
              type: 'SUBSCRIPTION_RENEWAL_REMINDER' as any,
              recipient: owner.mobile || owner.email,
              templateVars: {
                ownerName: owner.fullName || 'Partner',
                planName: sub.plan.name,
                renewalDate: invPeriodStart.toLocaleDateString('en-IN'),
                amount: `₹${(totalPaise / 100).toLocaleString('en-IN')}`,
              },
              idempotencyKey: `sub:renew-remind:${inv.id}`,
            });
          }
        } catch (err) {
          console.error(`Renewal invoicing failed for sub ${sub.id}:`, err);
        }
      }
    }

    // 3. Past Due Transitions (ACTIVE but period ended and has unpaid balance)
    const overdueCandidates = await (this.prisma.raw as any).subscription.findMany({
      where: {
        status: 'ACTIVE',
        currentPeriodEnd: { lt: now },
      },
      include: {
        invoices: {
          where: { status: { in: ['ISSUED', 'OVERDUE'] } },
        },
        plan: true,
      },
    });

    for (const sub of overdueCandidates) {
      if (sub.invoices.length > 0) {
        const graceEnd = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000); // 7-day grace
        await (this.prisma.raw as any).subscription.update({
          where: { id: sub.id },
          data: {
            status: 'PAST_DUE',
            gracePeriodEnd: graceEnd,
          },
        });

        await this.audit.log({
          action: 'SUBSCRIPTION_STATUS_CHANGED',
          entityType: 'Subscription',
          entityId: sub.id,
          tenantId: sub.tenantId,
          metadata: { from: 'ACTIVE', to: 'PAST_DUE', gracePeriodEnd: graceEnd },
        });

        results.movedPastDue++;

        try {
          const owner = await this.getTenantOwnerUser(sub.tenantId);
          if (owner?.mobile || owner?.email) {
            await this.notifications.dispatch({
              tenantId: sub.tenantId,
              type: 'SUBSCRIPTION_PAST_DUE' as any,
              recipient: owner.mobile || owner.email,
              templateVars: {
                ownerName: owner.fullName || 'Partner',
                invoiceNumber: sub.invoices[0].invoiceNumber,
                amount: `₹${(sub.invoices[0].balancePaise / 100).toLocaleString('en-IN')}`,
              },
              idempotencyKey: `sub:pastdue:${sub.id}:${now.toDateString()}`,
            });
          }
        } catch {
          // non-blocking
        }
      }
    }

    // 4. Past Due -> GRACE_PERIOD Transition
    const pastDueSubs = await (this.prisma.raw as any).subscription.findMany({
      where: {
        status: 'PAST_DUE',
        gracePeriodEnd: { gt: now },
      },
      include: {
        invoices: {
          where: { status: { in: ['ISSUED', 'OVERDUE'] } },
        },
      },
    });

    for (const sub of pastDueSubs) {
      await (this.prisma.raw as any).subscription.update({
        where: { id: sub.id },
        data: { status: 'GRACE_PERIOD' },
      });

      results.movedGracePeriod++;

      try {
        const owner = await this.getTenantOwnerUser(sub.tenantId);
        if (owner?.mobile || owner?.email) {
          const daysRemaining = Math.max(1, Math.ceil((new Date(sub.gracePeriodEnd).getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
          await this.notifications.dispatch({
            tenantId: sub.tenantId,
            type: 'SUBSCRIPTION_GRACE_PERIOD' as any,
            recipient: owner.mobile || owner.email,
            templateVars: {
              ownerName: owner.fullName || 'Partner',
              daysRemaining,
              gracePeriodEnd: new Date(sub.gracePeriodEnd).toLocaleDateString('en-IN'),
              invoiceNumber: sub.invoices[0]?.invoiceNumber || '',
              amount: `₹${((sub.invoices[0]?.balancePaise || 0) / 100).toLocaleString('en-IN')}`,
            },
            idempotencyKey: `sub:grace:${sub.id}:${now.toDateString()}`,
          });
        }
      } catch {
        // non-blocking
      }
    }

    // 5. Grace Period Expired -> SUSPENDED
    const suspendedCandidates = await (this.prisma.raw as any).subscription.findMany({
      where: {
        status: { in: ['PAST_DUE', 'GRACE_PERIOD'] },
        gracePeriodEnd: { lte: now },
      },
      include: {
        invoices: {
          where: { status: { in: ['ISSUED', 'OVERDUE'] } },
        },
      },
    });

    for (const sub of suspendedCandidates) {
      await (this.prisma.raw as any).subscription.update({
        where: { id: sub.id },
        data: { status: 'SUSPENDED' },
      });

      await this.audit.log({
        action: 'SUBSCRIPTION_SUSPENDED',
        entityType: 'Subscription',
        entityId: sub.id,
        tenantId: sub.tenantId,
        metadata: { reason: 'GRACE_PERIOD_EXPIRED', gracePeriodEnd: sub.gracePeriodEnd },
      });

      results.suspended++;

      try {
        const owner = await this.getTenantOwnerUser(sub.tenantId);
        if (owner?.mobile || owner?.email) {
          await this.notifications.dispatch({
            tenantId: sub.tenantId,
            type: 'SUBSCRIPTION_SUSPENDED' as any,
            recipient: owner.mobile || owner.email,
            templateVars: {
              ownerName: owner.fullName || 'Partner',
            },
            idempotencyKey: `sub:suspended:${sub.id}`,
          });
        }
      } catch {
        // non-blocking
      }
    }

    return results;
  }

  private async getTenantOwnerUser(tenantId: string) {
    const mem = await (this.prisma.raw as any).tenantMembership.findFirst({
      where: { tenantId, role: 'PG_OWNER' },
      include: { user: true },
    });
    return mem?.user;
  }

  private async generateNextInvoiceNumber(): Promise<string> {
    const dateStr = new Date().toISOString().slice(0, 7).replace('-', '');
    const count = await (this.prisma.raw as any).subscriptionInvoice.count({
      where: { invoiceNumber: { startsWith: `APN-SUB-${dateStr}-` } },
    });
    const seq = String(count + 1).padStart(5, '0');
    return `APN-SUB-${dateStr}-${seq}`;
  }
}
