import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@apnaspace/database';
import { PrismaService } from '../prisma/prisma.service';
import { TenantContext } from '../tenant/tenant-context';

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly prisma: PrismaService) {}

  async log(params: {
    action: string;
    entityType: string;
    entityId?: string;
    metadata?: Prisma.InputJsonValue;
    ip?: string;
    userAgent?: string;
    tenantId?: string;
    userId?: string;
  }): Promise<void> {
    try {
      const ctx = TenantContext.get();
      await this.prisma.raw.auditLog.create({
        data: {
          tenantId: params.tenantId ?? ctx?.tenantId,
          userId: params.userId ?? ctx?.userId,
          action: params.action,
          entityType: params.entityType,
          entityId: params.entityId,
          metadata: params.metadata,
          ip: params.ip,
          userAgent: params.userAgent,
        },
      });
    } catch (err: any) {
      this.logger.warn(`Failed to write audit log (${params.action}): ${err?.message}`);
    }
  }
}
