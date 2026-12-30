import { BadRequestException, Body, ConflictException, Controller, Get, NotFoundException, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { RoleCode, UserStatus } from '@apnaspace/database';
import { publicDiscoveryQuerySchema } from '@apnaspace/validation';
import { z } from 'zod';
import { hashPassword } from '../auth/auth.service';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { PrismaService } from '../prisma/prisma.service';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';
import { PublicDiscoveryService } from './public-discovery.service';

const publicInquirySchema = z.object({
  type: z.enum(['OWNER_ONBOARDING', 'RESIDENT_TOUR', 'SUPPORT']).default('RESIDENT_TOUR'),
  name: z.string().min(2).max(120),
  phone: z.string().min(6).max(25),
  email: z.string().email().optional(),
  city: z.string().max(80).optional(),
  pgName: z.string().max(150).optional(),
  slug: z.string().max(120).optional(),
  bedsCount: z.coerce.number().int().min(1).optional(),
  message: z.string().max(1000).optional(),
});

const registerOwnerSchema = z.object({
  fullName: z.string().min(2).max(120),
  email: z.string().email(),
  mobile: z.string().min(8).max(20),
  password: z.string().min(8).max(128),
  pgName: z.string().min(2).max(150),
  city: z.string().min(2).max(80).default('Bengaluru'),
  approxBeds: z.coerce.number().int().min(1).optional(),
  planId: z.string().min(1),
  billingCycle: z.enum(['MONTHLY', 'YEARLY']).default('MONTHLY'),
});

const completeOwnerPaymentSchema = z.object({
  tenantId: z.string().uuid(),
  providerPaymentId: z.string().min(1),
  providerSignature: z.string().optional(),
  outcome: z.enum(['SUCCESS', 'FAILED']).default('SUCCESS'),
  failureReason: z.string().max(300).optional(),
});

@ApiTags('public-discovery')
@Controller('public/pgs')
export class PublicDiscoveryController {
  constructor(
    private readonly discovery: PublicDiscoveryService,
    private readonly prisma: PrismaService,
    private readonly subscriptions: SubscriptionsService,
  ) {}

  @Get()
  async search(@Query(new ZodValidationPipe(publicDiscoveryQuerySchema)) query: unknown) {
    const res = await this.discovery.searchPgs(publicDiscoveryQuerySchema.parse(query));
    return { ...res, success: true, data: res.items };
  }

  @Get('nearby')
  async nearby(
    @Query('lat') lat: string,
    @Query('lng') lng: string,
    @Query('radiusKm') radiusKm?: string,
    @Query('limit') limit?: string,
  ) {
    const parsedLat = parseFloat(lat);
    const parsedLng = parseFloat(lng);
    const parsedRadius = radiusKm ? parseFloat(radiusKm) : 15;
    const parsedLimit = limit ? parseInt(limit, 10) : 12;

    if (isNaN(parsedLat) || isNaN(parsedLng)) {
      return { success: false, data: [], items: [], total: 0, error: 'Valid lat and lng query parameters are required' };
    }

    const res = await this.discovery.searchNearby(parsedLat, parsedLng, parsedRadius, parsedLimit);
    return { ...res, success: true, data: res.items };
  }

  @Get('cities')
  async cities() {
    const res = await this.discovery.getDistinctCities();
    return { ...res, success: true, data: res.items };
  }

  @Get(':slug')
  async getBySlug(@Param('slug') slug: string) {
    const res = await this.discovery.getBySlug(slug);
    return { success: true, data: res, ...res };
  }

  @Post('inquiries')
  async submitInquiry(
    @Body(new ZodValidationPipe(publicInquirySchema)) body: z.infer<typeof publicInquirySchema>,
  ) {
    const log = await this.prisma.raw.auditLog.create({
      data: {
        action: `PUBLIC_INQUIRY_${body.type}`,
        entityType: 'PublicInquiry',
        entityId: body.slug || body.phone,
        metadata: body as unknown as Record<string, string | number>,
      },
    });
    return {
      success: true,
      data: { id: log.id, received: true },
    };
  }

  @Post('register-owner')
  async registerOwner(
    @Body(new ZodValidationPipe(registerOwnerSchema)) body: z.infer<typeof registerOwnerSchema>,
  ) {
    const cleanEmail = body.email.trim().toLowerCase();
    const rawMobile = body.mobile.trim();
    const cleanMobile = rawMobile.startsWith('+') ? rawMobile : `+91${rawMobile.replace(/\D/g, '').slice(-10)}`;

    const existingUser = await this.prisma.raw.user.findFirst({
      where: { OR: [{ email: cleanEmail }, { mobile: cleanMobile }] },
    });
    if (existingUser) {
      throw new ConflictException('An account with this email or mobile already exists');
    }

    const plan = await (this.prisma.raw as any).subscriptionPlan.findFirst({
      where: {
        OR: [{ id: body.planId }, { slug: body.planId.toLowerCase() }],
      },
    });
    if (!plan || !plan.active) {
      throw new NotFoundException('Selected subscription plan not found');
    }

    const baseSlug = body.pgName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) || 'pg';
    const slug = `${baseSlug}-${Math.floor(1000 + Math.random() * 9000)}`;
    const passwordHash = await hashPassword(body.password);

    const now = new Date();
    const periodEnd = new Date(now);
    if (body.billingCycle === 'YEARLY') periodEnd.setFullYear(periodEnd.getFullYear() + 1);
    else periodEnd.setMonth(periodEnd.getMonth() + 1);

    const subtotalPaise =
      body.billingCycle === 'YEARLY' ? plan.yearlyPricePaise : plan.monthlyPricePaise;
    const taxPaise = Math.round(subtotalPaise * 0.18);
    const totalPaise = subtotalPaise + taxPaise;

    const created = await this.prisma.raw.$transaction(async (tx: any) => {
      const tenant = await tx.tenant.create({
        data: {
          name: body.pgName.trim(),
          slug,
          status: 'PENDING_APPROVAL',
        },
      });

      const user = await tx.user.create({
        data: {
          email: cleanEmail,
          mobile: cleanMobile,
          passwordHash,
          status: UserStatus.DISABLED,
        },
      });

      await tx.tenantMembership.create({
        data: {
          tenantId: tenant.id,
          userId: user.id,
          role: RoleCode.PG_OWNER,
        },
      });

      const role = await tx.role.findUnique({ where: { code: RoleCode.PG_OWNER } });
      if (role) {
        await tx.userRole.create({ data: { userId: user.id, roleId: role.id } });
      }

      await tx.property.create({
        data: {
          tenantId: tenant.id,
          name: body.pgName.trim(),
          slug,
          city: body.city.trim(),
          contactPhone: cleanMobile,
          contactEmail: cleanEmail,
        },
      });

      const subscription = await tx.subscription.create({
        data: {
          tenantId: tenant.id,
          planId: plan.id,
          status: 'PAST_DUE',
          billingCycle: body.billingCycle,
          currentPeriodStart: now,
          currentPeriodEnd: periodEnd,
        },
      });

      const invCount = await tx.subscriptionInvoice.count();
      const dateStr = now.toISOString().slice(0, 7).replace('-', '');
      const invoiceNumber = `APN-SUB-${dateStr}-${String(invCount + 1).padStart(5, '0')}`;

      const invoice = await tx.subscriptionInvoice.create({
        data: {
          invoiceNumber,
          tenantId: tenant.id,
          subscriptionId: subscription.id,
          planId: plan.id,
          billingCycle: body.billingCycle,
          subtotalPaise,
          discountPaise: 0,
          taxPaise,
          totalPaise,
          balancePaise: totalPaise,
          status: 'ISSUED',
          issueDate: now,
          dueDate: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
        },
      });

      return { tenant, user, subscription, invoice };
    });

    const paymentSession = await this.subscriptions.initiatePayment(
      created.tenant.id,
      created.invoice.id,
      'ONLINE',
    );

    return {
      success: true,
      data: {
        tenantId: created.tenant.id,
        tenantSlug: created.tenant.slug,
        userId: created.user.id,
        status: 'PENDING_APPROVAL',
        plan: {
          id: plan.id,
          name: plan.name,
          billingCycle: body.billingCycle,
          subtotalPaise,
          taxPaise,
          totalPaise,
        },
        invoice: {
          id: created.invoice.id,
          invoiceNumber: created.invoice.invoiceNumber,
          totalPaise,
        },
        payment: paymentSession.payment,
        gateway: paymentSession.gateway,
      },
    };
  }

  @Post('register-owner/complete-payment')
  async completeOwnerPayment(
    @Body(new ZodValidationPipe(completeOwnerPaymentSchema))
    body: z.infer<typeof completeOwnerPaymentSchema>,
  ) {
    const paymentRecord = await (this.prisma.raw as any).subscriptionPayment.findUnique({
      where: { providerPaymentId: body.providerPaymentId },
    });
    if (!paymentRecord || paymentRecord.tenantId !== body.tenantId) {
      throw new NotFoundException('Payment session not found for this tenant');
    }

    const result = await this.subscriptions.verifyAndApplyPayment({
      providerPaymentId: body.providerPaymentId,
      providerSignature: body.providerSignature,
      outcome: body.outcome,
      failureReason: body.failureReason,
    });

    if (body.outcome === 'FAILED' || !result.success) {
      return {
        success: false,
        data: { activated: false, canLogin: false, status: 'FAILED' },
      };
    }

    await this.prisma.raw.$transaction(async (tx: any) => {
      await tx.tenant.update({
        where: { id: body.tenantId },
        data: { status: 'ACTIVE' },
      });
      const owners = await tx.tenantMembership.findMany({
        where: { tenantId: body.tenantId, role: RoleCode.PG_OWNER },
        select: { userId: true },
      });
      if (owners.length > 0) {
        await tx.user.updateMany({
          where: { id: { in: owners.map((o: any) => o.userId) } },
          data: { status: UserStatus.ACTIVE },
        });
      }
    });

    return {
      success: true,
      data: { activated: true, canLogin: true },
    };
  }
}
