import { ConflictException, Injectable } from '@nestjs/common';
import { RoleCode, UserStatus } from '@apnaspace/database';
import type { CreateStaffInput } from '@apnaspace/validation';
import { hashPassword } from '../auth/auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { TenantContext } from '../tenant/tenant-context';

@Injectable()
export class StaffService {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    const memberships = await this.prisma.db.tenantMembership.findMany({
      where: {
        role: { in: [RoleCode.PG_OWNER, RoleCode.PG_MANAGER, RoleCode.PG_STAFF] },
      },
      include: {
        user: {
          select: { id: true, email: true, mobile: true, status: true, createdAt: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
    return {
      success: true,
      data: memberships.map((m) => ({
        membershipId: m.id,
        role: m.role,
        user: m.user,
      })),
    };
  }

  async create(input: CreateStaffInput) {
    const tenantId = TenantContext.requireTenantId();
    const passwordHash = await hashPassword(input.password);

    const existing = await this.prisma.raw.user.findFirst({
      where: {
        OR: [
          { mobile: input.mobile },
          ...(input.email ? [{ email: input.email }] : []),
        ],
      },
    });

    if (existing) {
      const mem = await this.prisma.raw.tenantMembership.findUnique({
        where: { tenantId_userId: { tenantId, userId: existing.id } },
      });
      if (mem) {
        throw new ConflictException('User is already a member of this PG');
      }
      await this.prisma.raw.tenantMembership.create({
        data: {
          tenantId,
          userId: existing.id,
          role: input.role as RoleCode,
        },
      });
      return { success: true, data: { userId: existing.id, created: false } };
    }

    const user = await this.prisma.raw.user.create({
      data: {
        mobile: input.mobile,
        email: input.email ?? `${input.mobile.replace(/\D/g, '')}@staff.apnaspace.local`,
        passwordHash,
        status: UserStatus.ACTIVE,
      },
    });

    await this.prisma.raw.tenantMembership.create({
      data: {
        tenantId,
        userId: user.id,
        role: input.role as RoleCode,
      },
    });

    await this.prisma.raw.userRole.create({
      data: {
        userId: user.id,
        tenantId,
        roleId: await this.requireRoleId(input.role),
      },
    });

    return { success: true, data: { userId: user.id, created: true } };
  }

  private async requireRoleId(role: 'PG_MANAGER' | 'PG_STAFF'): Promise<string> {
    const row = await this.prisma.raw.role.findFirst({
      where: { code: role },
    });
    if (!row) throw new Error(`Role ${role} missing in database seed`);
    return row.id;
  }
}