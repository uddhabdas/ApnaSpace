import { Injectable, NotFoundException } from '@nestjs/common';
import type { PublicLeadInput, ReserveTokenInput, ScheduleVisitInput } from '@apnaspace/validation';
import { PrismaService } from '../prisma/prisma.service';
import { TenantContext } from '../tenant/tenant-context';

@Injectable()
export class LeadsService {
  constructor(private readonly prisma: PrismaService) {}

  private async resolvePublicTenant(slug: string) {
    const profile = await this.prisma.raw.tenantPublicProfile.findFirst({
      where: {
        slug,
        visibility: 'PUBLIC',
        tenant: { status: 'ACTIVE' },
      },
      include: { tenant: { include: { settings: true } } },
    });
    if (!profile) {
      throw new NotFoundException(`Public PG with slug '${slug}' not found`);
    }
    return profile;
  }

  async createPublicInquiry(slug: string, input: PublicLeadInput) {
    const profile = await this.resolvePublicTenant(slug);
    const tenantId = profile.tenantId;
    const lead = await this.prisma.raw.$transaction(async (tx) => {
      await tx.enquiry.create({
        data: {
          tenantId,
          name: input.name,
          phone: input.phone,
          message: input.message,
        },
      });
      return tx.lead.create({
        data: {
          tenantId,
          profileSlug: slug,
          name: input.name,
          phone: input.phone,
          email: input.email,
          message: input.message,
          moveInDate: input.moveInDate,
          bedId: input.bedId,
          status: 'INQUIRY',
          source: 'PUBLIC_PG',
        },
      });
    });
    return { success: true, data: { leadId: lead.id, status: lead.status } };
  }

  async reservePublicToken(slug: string, input: ReserveTokenInput) {
    const profile = await this.resolvePublicTenant(slug);
    const settings = profile.tenant.settings;
    const tokenAmountPaise = settings?.tokenBookingAmountPaise ?? 500_000;
    const lead = await this.prisma.raw.lead.create({
      data: {
        tenantId: profile.tenantId,
        profileSlug: slug,
        name: input.name,
        phone: input.phone,
        bedId: input.bedId,
        status: 'TOKEN_PENDING',
        tokenAmountPaise,
        source: 'PUBLIC_PG',
      },
    });
    return {
      success: true,
      data: {
        leadId: lead.id,
        status: lead.status,
        tokenAmountPaise,
        tokenAmountRupees: tokenAmountPaise / 100,
        pgName: profile.name,
        contactPhone: profile.contactPhone,
      },
    };
  }

  async listForTenant(status?: string) {
    const data = await this.prisma.db.lead.findMany({
      where: status ? { status: status as never } : {},
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    return { success: true, data };
  }

  async scheduleVisit(leadId: string, input: ScheduleVisitInput) {
    const updated = await this.prisma.db.lead.update({
      where: { id: leadId },
      data: {
        visitScheduledAt: input.visitScheduledAt,
        status: 'VISIT_SCHEDULED',
        message: input.notes ?? undefined,
      },
    });
    return { success: true, data: updated };
  }

  async updateStatus(leadId: string, status: string) {
    const updated = await this.prisma.db.lead.update({
      where: { id: leadId },
      data: { status: status as never },
    });
    return { success: true, data: updated };
  }

  async markTokenPaid(leadId: string, paymentReference?: string) {
    const updated = await this.prisma.db.lead.update({
      where: { id: leadId },
      data: {
        status: 'TOKEN_PAID',
        tokenPaymentId: paymentReference ?? `manual-${Date.now()}`,
      },
    });
    return { success: true, data: updated };
  }
}