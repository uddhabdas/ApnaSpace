import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { RoleCode, UserStatus } from '@apnaspace/database';
import { hashPassword } from '../auth/auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { TenantContext } from '../tenant/tenant-context';

@Injectable()
export class StaffService {
  constructor(private readonly prisma: PrismaService) {}

  async listStaff() {
    const tenantId = TenantContext.requireTenantId();
    const memberships = await this.prisma.raw.tenantMembership.findMany({
      where: {
        tenantId,
        role: { in: [RoleCode.PG_OWNER, RoleCode.PG_MANAGER, RoleCode.PG_STAFF] },
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            mobile: true,
            status: true,
            createdAt: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      success: true,
      data: memberships.map((m) => ({
        id: m.id,
        userId: m.userId,
        roleCode: m.role,
        status: m.user.status,
        createdAt: m.createdAt,
        email: m.user.email,
        mobile: m.user.mobile,
        userStatus: m.user.status,
      })),
    };
  }

  async inviteStaff(input: {
    mobile: string;
    email?: string;
    password: string;
    roleCode: 'PG_MANAGER' | 'PG_STAFF';
  }) {
    const tenantId = TenantContext.requireTenantId();
    const cleanMobile = input.mobile.trim();
    const cleanEmail = input.email?.trim().toLowerCase() || null;

    let user = await this.prisma.raw.user.findFirst({
      where: {
        OR: [
          { mobile: cleanMobile },
          ...(cleanEmail ? [{ email: cleanEmail }] : []),
        ],
      },
    });

    if (!user) {
      const passwordHash = await hashPassword(input.password);
      user = await this.prisma.raw.user.create({
        data: {
          mobile: cleanMobile,
          email: cleanEmail,
          passwordHash,
          status: UserStatus.ACTIVE,
        },
      });
    }

    const existing = await this.prisma.raw.tenantMembership.findFirst({
      where: { tenantId, userId: user.id },
    });
    if (existing) {
      throw new ConflictException('User is already a member of this PG');
    }

    const roleCode =
      input.roleCode === 'PG_MANAGER' ? RoleCode.PG_MANAGER : RoleCode.PG_STAFF;

    const membership = await this.prisma.raw.tenantMembership.create({
      data: {
        tenantId,
        userId: user.id,
        role: roleCode,
      },
    });

    const role = await this.prisma.raw.role.findUnique({ where: { code: roleCode } });
    if (role) {
      const existingUr = await this.prisma.raw.userRole.findFirst({
        where: { userId: user.id, roleId: role.id },
      });
      if (!existingUr) {
        await this.prisma.raw.userRole.create({
          data: { userId: user.id, roleId: role.id },
        });
      }
    }

    return {
      success: true,
      data: {
        id: membership.id,
        userId: user.id,
        email: user.email,
        mobile: user.mobile,
        roleCode: membership.role,
        status: user.status,
      },
    };
  }

  async updateStaff(
    membershipId: string,
    input: { roleCode?: 'PG_MANAGER' | 'PG_STAFF'; status?: 'ACTIVE' | 'SUSPENDED' },
  ) {
    const tenantId = TenantContext.requireTenantId();
    const existing = await this.prisma.raw.tenantMembership.findFirst({
      where: { id: membershipId, tenantId },
    });
    if (!existing) throw new NotFoundException('Staff membership not found');
    if (existing.role === RoleCode.PG_OWNER) {
      throw new BadRequestException('Cannot modify PG Owner membership');
    }

    const updated = await this.prisma.raw.tenantMembership.update({
      where: { id: membershipId },
      data: {
        ...(input.roleCode ? { role: input.roleCode as RoleCode } : {}),
      },
    });

    if (input.status) {
      await this.prisma.raw.user.update({
        where: { id: existing.userId },
        data: { status: input.status as UserStatus },
      });
    }

    return { success: true, data: updated };
  }

  async removeStaff(membershipId: string) {
    const tenantId = TenantContext.requireTenantId();
    const existing = await this.prisma.raw.tenantMembership.findFirst({
      where: { id: membershipId, tenantId },
    });
    if (!existing) throw new NotFoundException('Staff membership not found');
    if (existing.role === RoleCode.PG_OWNER) {
      throw new BadRequestException('Cannot remove PG Owner');
    }

    await this.prisma.raw.tenantMembership.delete({ where: { id: membershipId } });
    return { success: true };
  }
}
