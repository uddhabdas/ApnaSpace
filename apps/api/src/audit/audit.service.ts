import { Injectable } from '@nestjs/common';
import { Prisma } from '@apnaspace/database';
import { PrismaService } from '../prisma/prisma.service';
import { TenantContext } from '../tenant/tenant-context';

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async log(params: {
    action: string;
    entityType: string;
    entityId?: string;
    metadata?: Prisma.InputJsonValue;
    ip?: string;
    userAgent?: string;
  }): Promise<void> {
    const ctx = TenantContext.get();
    await this.prisma.raw.auditLog.create({
      data: {
        tenantId: ctx?.tenantId,
        userId: ctx?.userId,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId,
        metadata: params.metadata,
        ip: params.ip,
        userAgent: params.userAgent,
      },
    });
  }
}
