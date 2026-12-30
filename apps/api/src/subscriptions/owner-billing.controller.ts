import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { z } from 'zod';
import {
  downgradeSubscriptionSchema,
  initiateSubscriptionPaymentSchema,
  upgradeSubscriptionSchema,
  verifySubscriptionPaymentSchema,
} from '@apnaspace/validation';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { TenantContext } from '../tenant/tenant-context';
import { SubscriptionsService } from './subscriptions.service';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('owner-billing')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('PG_OWNER')
@Controller('owner/billing')
export class OwnerBillingController {
  constructor(
    private readonly subscriptions: SubscriptionsService,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Current subscription status, plan details, trial info, and usage vs limits
   */
  @Get()
  @Get('summary')
  async getSummary() {
    const tenantId = TenantContext.requireTenantId();
    const data = await this.subscriptions.getTenantSubscription(tenantId);
    const invoices = await (this.prisma.raw as any).subscriptionInvoice.findMany({
      where: { tenantId },
      orderBy: { issueDate: 'desc' },
      include: {
        plan: true,
        payments: true,
      },
    });

    return {
      success: true,
      data: {
        ...data,
        subscription: data,
        usage: data.usage,
        recentInvoices: invoices.length > 0 ? invoices : (data.invoices || []),
      },
    };
  }

  /**
   * List all subscription invoices for this PG
   */
  @Get('invoices')
  async getInvoices() {
    const tenantId = TenantContext.requireTenantId();
    const data = await (this.prisma.raw as any).subscriptionInvoice.findMany({
      where: { tenantId },
      orderBy: { issueDate: 'desc' },
      include: {
        plan: true,
        payments: {
          select: {
            id: true,
            paymentNumber: true,
            status: true,
            amountPaise: true,
            paidAt: true,
          },
        },
      },
    });
    return { success: true, data };
  }

  /**
   * Single invoice detail
   */
  @Get('invoices/:id')
  async getInvoiceDetail(@Param('id') id: string) {
    const tenantId = TenantContext.requireTenantId();
    const data = await (this.prisma.raw as any).subscriptionInvoice.findFirst({
      where: { id, tenantId },
      include: {
        plan: { include: { entitlements: true } },
        payments: true,
      },
    });
    if (!data) {
      throw new NotFoundException('Subscription invoice not found');
    }
    return { success: true, data };
  }

  /**
   * Initiate payment for a subscription invoice
   */
  @Post('subscriptions/pay')
  async initiatePayment(
    @Body(new ZodValidationPipe(initiateSubscriptionPaymentSchema)) body: unknown,
  ) {
    const input = initiateSubscriptionPaymentSchema.parse(body);
    const tenantId = TenantContext.requireTenantId();
    const data = await this.subscriptions.initiatePayment(tenantId, input.invoiceId, input.paymentMethod);
    return { success: true, data };
  }

  /**
   * Verify and apply payment completion
   */
  @Post('subscriptions/pay/verify')
  async verifyPayment(
    @Req() req: Request,
    @Body(new ZodValidationPipe(verifySubscriptionPaymentSchema)) body: unknown,
  ) {
    const input = verifySubscriptionPaymentSchema.parse(body);
    const actorUserId = (req as any).user?.id;
    const data = await this.subscriptions.verifyAndApplyPayment({
      providerPaymentId: input.providerPaymentId,
      providerSignature: input.providerSignature,
      actorUserId,
    });
    return data;
  }

  /**
   * Upgrade to a higher plan
   */
  @Post('subscriptions/upgrade')
  async upgradePlan(
    @Body(new ZodValidationPipe(upgradeSubscriptionSchema)) body: unknown,
  ) {
    const input = upgradeSubscriptionSchema.parse(body);
    const tenantId = TenantContext.requireTenantId();
    const targetPlanId = (input.targetPlanId || input.newPlanId)!;
    const data = await this.subscriptions.handleUpgrade(
      tenantId,
      targetPlanId,
      input.couponCode,
      input.billingCycle,
    );
    return { success: true, data };
  }

  /**
   * Downgrade to a lower plan
   */
  @Post('subscriptions/downgrade')
  async downgradePlan(
    @Body(new ZodValidationPipe(downgradeSubscriptionSchema)) body: unknown,
  ) {
    const input = downgradeSubscriptionSchema.parse(body);
    const tenantId = TenantContext.requireTenantId();
    const targetPlanId = (input.targetPlanId || input.newPlanId)!;
    const data = await this.subscriptions.handleDowngrade(tenantId, targetPlanId);
    return data;
  }

  /**
   * Cancel subscription auto-renewal
   */
  @Post('subscriptions/cancel')
  async cancelSubscription(
    @Body(new ZodValidationPipe(z.object({ reason: z.string().max(500).optional() })))
    body: { reason?: string },
  ) {
    const tenantId = TenantContext.requireTenantId();
    const data = await this.subscriptions.cancelSubscription(tenantId, body?.reason);
    return { success: true, data };
  }
}
