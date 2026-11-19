import { Injectable, UnauthorizedException } from '@nestjs/common';
import { DomainVerificationStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TenantResolverService {
  constructor(private readonly prisma: PrismaService) {}

  normalizeHost(hostHeader: string | undefined): string | null {
    if (!hostHeader) return null;
    const host = hostHeader.split(',')[0]?.trim().toLowerCase() ?? '';
    const withoutPort = host.replace(/:\d+$/, '');
    return withoutPort || null;
  }

  async resolveFromHost(hostHeader: string | undefined) {
    const host = this.normalizeHost(hostHeader);
    if (!host) return null;
    const domain = await this.prisma.raw.tenantDomain.findUnique({
      where: { domain: host },
      include: { tenant: true },
    });
    if (!domain) return null;
    if (domain.verificationStatus !== DomainVerificationStatus.VERIFIED) {
      throw new UnauthorizedException('Tenant domain is not verified');
    }
    return domain.tenant;
  }

  async resolveFromId(tenantId: string | undefined) {
    if (!tenantId) return null;
    const tenant = await this.prisma.raw.tenant.findUnique({
      where: { id: tenantId },
    });
    return tenant;
  }

  async resolveTenant(params: { host?: string; tenantId?: string }) {
    if (params.tenantId) {
      const tenant = await this.resolveFromId(params.tenantId);
      if (tenant) return tenant;
    }
    return this.resolveFromHost(params.host);
  }
}
