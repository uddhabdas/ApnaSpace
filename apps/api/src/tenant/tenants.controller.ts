import { Controller, Get, NotFoundException, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PrismaService } from '../prisma/prisma.service';
import { TenantContext } from './tenant-context';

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
}
