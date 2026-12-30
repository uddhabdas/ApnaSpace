import { Body, Controller, Get, NotFoundException, Patch, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { z } from 'zod';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { PrismaService } from '../prisma/prisma.service';
import { TenantContext } from './tenant-context';

const updateTenantSettingsSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  timezone: z.string().min(2).max(60).optional(),
  currency: z.string().min(3).max(10).optional(),
  billingDay: z.number().int().min(1).max(28).optional(),
  kycMandatory: z.boolean().optional(),
  agreementMandatory: z.boolean().optional(),
  paymentMandatoryBeforeCheckin: z.boolean().optional(),
  lateFeePaise: z.number().int().min(0).optional(),
});

@ApiTags('tenants')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('tenants')
export class TenantsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('current')
  async current(@Req() req: Request) {
    const ctx = TenantContext.get();
    if (!ctx?.tenantId) {
      throw new NotFoundException('No tenant in context');
    }
    const tenant = await this.prisma.raw.tenant.findUnique({
      where: { id: ctx.tenantId },
      include: { branding: true, settings: true, features: true },
    });
    if (!tenant) throw new NotFoundException('Tenant not found');
    return {
      success: true,
      data: {
        id: tenant.id,
        slug: tenant.slug,
        name: tenant.name,
        branding: tenant.branding,
        settings: tenant.settings,
        features: tenant.features,
        requestHost: req.headers.host ?? null,
      },
    };
  }

  @Get('current/branding')
  async branding() {
    const ctx = TenantContext.get();
    if (!ctx?.tenantId) {
      throw new NotFoundException('No tenant in context');
    }
    const branding = await this.prisma.raw.tenantBranding.findUnique({
      where: { tenantId: ctx.tenantId },
    });
    return { success: true, data: branding };
  }

  @Patch('current/settings')
  @UseGuards(RolesGuard)
  @Roles('PG_OWNER', 'PG_MANAGER')
  async updateSettings(
    @Body(new ZodValidationPipe(updateTenantSettingsSchema))
    body: z.infer<typeof updateTenantSettingsSchema>,
  ) {
    const tenantId = TenantContext.requireTenantId();
    const { name, ...settingsFields } = body;

    if (name) {
      await this.prisma.raw.tenant.update({
        where: { id: tenantId },
        data: { name },
      });
    }

    const settings = await this.prisma.raw.tenantSettings.upsert({
      where: { tenantId },
      create: { tenantId, ...settingsFields },
      update: settingsFields,
    });

    return { success: true, data: settings };
  }
}
