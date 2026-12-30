import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Post,
  Query,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'crypto';
import { z } from 'zod';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import {
  manualSubscriptionActionSchema,
  subscriptionListQuerySchema,
} from '@apnaspace/validation';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { SubscriptionsService } from './subscriptions.service';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('admin-subscriptions')
@Controller()
export class AdminSubscriptionsController {
  constructor(
    private readonly subscriptions: SubscriptionsService,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Super Admin: List all subscriptions across tenant fleet
   */
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PLATFORM_SUPER_ADMIN')
  @Get('platform/subscriptions')
  async listSubscriptions(
    @Query(new ZodValidationPipe(subscriptionListQuerySchema)) query: unknown,
  ) {
    const q = subscriptionListQuerySchema.parse(query);
    const skip = (q.page - 1) * q.limit;

    const where: any = {};
    if (q.status) where.status = q.status;
    if (q.planId) where.planId = q.planId;
    if (q.billingCycle) where.billingCycle = q.billingCycle;
    if (q.search) {
      where.tenant = {
        OR: [
          { name: { contains: q.search, mode: 'insensitive' } },
          { slug: { contains: q.search, mode: 'insensitive' } },
        ],
      };
    }

    const [items, total] = await Promise.all([
      (this.prisma.raw as any).subscription.findMany({
        where,
        skip,
        take: q.limit,
        orderBy: { createdAt: 'desc' },
        include: {
          tenant: { select: { id: true, name: true, slug: true, status: true } },
          plan: { select: { id: true, name: true, slug: true } },
        },
      }),
      (this.prisma.raw as any).subscription.count({ where }),
    ]);

    return {
      success: true,
      data: items,
      meta: {
        page: q.page,
        limit: q.limit,
        total,
        totalPages: Math.ceil(total / q.limit),
      },
    };
  }

  /**
   * Super Admin: Single subscription details with usage and invoices
   */
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PLATFORM_SUPER_ADMIN')
  @Get('platform/subscriptions/:id')
  async getSubscriptionDetail(@Param('id') id: string) {
    const sub = await (this.prisma.raw as any).subscription.findUnique({
      where: { id },
      include: {
        tenant: true,
        plan: { include: { entitlements: true } },
        invoices: {
          orderBy: { issueDate: 'desc' },
          include: { payments: true },
        },
        payments: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!sub) return { success: false, error: { message: 'Subscription not found' } };

    const tenantDetails = await this.subscriptions.getTenantSubscription(sub.tenantId);
    return {
      success: true,
      data: {
        ...sub,
        usage: tenantDetails.usage,
      },
    };
  }

  /**
   * Super Admin: Manually extend subscription
   */
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PLATFORM_SUPER_ADMIN')
  @Post('platform/subscriptions/:id/extend')
  async extendSubscription(
    @Req() req: Request,
    @Param('id') id: string,
    @Body('days') days?: number,
    @Body('reason') reason?: string,
  ) {
    const actorUserId = (req as any).user?.id;
    const data = await this.subscriptions.manualExtendSubscription(
      id,
      days || 30,
      reason || 'Manual extension granted by platform admin',
      actorUserId,
    );
    return { success: true, data };
  }

  /**
   * Super Admin: Suspend or Reactivate subscription
   */
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PLATFORM_SUPER_ADMIN')
  @Post('platform/subscriptions/:id/status')
  async changeSubscriptionStatus(
    @Req() req: Request,
    @Param('id') id: string,
    @Body('status') status: string,
    @Body('reason') reason?: string,
  ) {
    const actorUserId = (req as any).user?.id;
    const data = await this.subscriptions.manualStatusChange(id, status, reason, actorUserId);
    return { success: true, data };
  }

  /**
   * Super Admin: Commercial Revenue Analytics
   */
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PLATFORM_SUPER_ADMIN')
  @Get('platform/billing/revenue')
  async getRevenueAnalytics() {
    const data = await this.subscriptions.getRevenueMetrics();
    return { success: true, data };
  }

  /**
   * Super Admin: Pending Owner Payments Drill-down
   */
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PLATFORM_SUPER_ADMIN')
  @Get('platform/billing/pending-payments')
  async getPendingOwnerPayments() {
    const data = await this.subscriptions.getPendingOwnerPayments();
    return { success: true, data };
  }

  /**
   * Webhook: Ingest subscription payment events
   */
  @Post('platform/billing/webhook')
  async handleSubscriptionWebhook(
    @Headers('x-webhook-signature') signature: string,
    @Body(
      new ZodValidationPipe(
        z.object({
          providerPaymentId: z.string().min(1).optional(),
          paymentId: z.string().min(1).optional(),
          status: z.string().optional(),
          eventType: z.string().optional(),
          failureReason: z.string().optional(),
        }),
      ),
    )
    body: {
      providerPaymentId?: string;
      paymentId?: string;
      status?: string;
      eventType?: string;
      failureReason?: string;
    },
  ) {
    const secret = process.env.PAYMENT_WEBHOOK_SECRET;
    if (process.env.NODE_ENV === 'production' || secret) {
      if (!secret || !signature) {
        throw new UnauthorizedException('Missing webhook signature');
      }
      const expected = createHmac('sha256', secret).update(JSON.stringify(body)).digest('hex');
      const sigBuf = Buffer.from(signature);
      const expBuf = Buffer.from(expected);
      if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
        throw new UnauthorizedException('Invalid webhook signature');
      }
    }

    // Idempotent webhook handling
    const providerPaymentId = body.providerPaymentId || body.paymentId;
    if (!providerPaymentId) {
      return { received: false, error: 'Missing providerPaymentId' };
    }

    const outcome = body.status === 'SUCCESS' || body.eventType === 'PAYMENT_SUCCESS' ? 'SUCCESS' : 'FAILED';
    const result = await this.subscriptions.verifyAndApplyPayment({
      providerPaymentId,
      providerSignature: signature,
      outcome,
      failureReason: body.failureReason,
    });

    return { received: true, result };
  }
}
