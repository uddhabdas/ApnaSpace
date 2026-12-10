import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ComplaintStatus, RoleCode } from '@apnaspace/database';
import type {
  ComplaintListQuery,
  CreateComplaintCommentInput,
  CreateComplaintInput,
  UpdateComplaintInput,
} from '@apnaspace/validation';
import { pageMeta, skipTake } from '../common/pagination';
import { PrismaService } from '../prisma/prisma.service';
import { TenantContext } from '../tenant/tenant-context';

const complaintInclude = {
  resident: {
    select: {
      id: true,
      user: { select: { id: true, email: true, mobile: true } },
      profile: { select: { fullName: true } },
    },
  },
  assignee: {
    select: { id: true, email: true, mobile: true },
  },
  comments: {
    orderBy: { createdAt: 'asc' as const },
    include: {
      user: { select: { id: true, email: true, mobile: true } },
    },
  },
};

@Injectable()
export class ComplaintsService {
  constructor(private readonly prisma: PrismaService) {}

  async listMyComplaints(userId: string) {
    const resident = await this.prisma.db.resident.findFirst({
      where: { userId },
    });
    if (!resident) {
      throw new NotFoundException('Resident profile not found');
    }

    const complaints = await this.prisma.db.complaint.findMany({
      where: { residentId: resident.id },
      orderBy: { createdAt: 'desc' },
      include: {
        assignee: {
          select: { id: true, email: true, mobile: true },
        },
        comments: {
          orderBy: { createdAt: 'asc' },
          include: {
            user: { select: { id: true, email: true, mobile: true } },
          },
        },
      },
    });

    return { success: true, data: complaints };
  }

  async getMyComplaint(userId: string, complaintId: string) {
    const resident = await this.prisma.db.resident.findFirst({
      where: { userId },
    });
    if (!resident) {
      throw new NotFoundException('Resident profile not found');
    }

    const complaint = await this.prisma.db.complaint.findFirst({
      where: { id: complaintId, residentId: resident.id },
      include: {
        assignee: {
          select: { id: true, email: true, mobile: true },
        },
        comments: {
          orderBy: { createdAt: 'asc' },
          include: {
            user: { select: { id: true, email: true, mobile: true } },
          },
        },
      },
    });

    if (!complaint) {
      throw new NotFoundException('Complaint not found');
    }

    return { success: true, data: complaint };
  }

  async createMyComplaint(userId: string, input: CreateComplaintInput) {
    const resident = await this.prisma.db.resident.findFirst({
      where: { userId },
    });
    if (!resident) {
      throw new NotFoundException('Resident profile not found');
    }

    const complaint = await this.prisma.db.complaint.create({
      data: {
        tenantId: resident.tenantId,
        residentId: resident.id,
        category: input.category,
        title: input.title,
        description: input.description,
        status: ComplaintStatus.OPEN,
      },
      include: {
        assignee: {
          select: { id: true, email: true, mobile: true },
        },
        comments: true,
      },
    });

    return { success: true, data: complaint };
  }

  async addMyComment(
    userId: string,
    complaintId: string,
    input: CreateComplaintCommentInput,
  ) {
    const resident = await this.prisma.db.resident.findFirst({
      where: { userId },
    });
    if (!resident) {
      throw new NotFoundException('Resident profile not found');
    }

    const complaint = await this.prisma.db.complaint.findFirst({
      where: { id: complaintId, residentId: resident.id },
    });
    if (!complaint) {
      throw new NotFoundException('Complaint not found');
    }

    const comment = await this.prisma.db.complaintComment.create({
      data: {
        tenantId: resident.tenantId,
        complaintId,
        userId,
        body: input.body,
      },
      include: {
        user: { select: { id: true, email: true, mobile: true } },
      },
    });

    return { success: true, data: comment };
  }

  async listForTenant(query: ComplaintListQuery) {
    const tenantId = TenantContext.requireTenantId();
    const { skip, take } = skipTake(query.page, query.limit);
    const where =
      query.status === 'ALL'
        ? { tenantId }
        : { tenantId, status: query.status as ComplaintStatus };

    const [items, total] = await Promise.all([
      this.prisma.db.complaint.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take,
        include: complaintInclude,
      }),
      this.prisma.db.complaint.count({ where }),
    ]);

    return {
      success: true,
      data: items,
      meta: pageMeta(query.page, query.limit, total),
    };
  }

  async getForTenant(complaintId: string) {
    const tenantId = TenantContext.requireTenantId();
    const complaint = await this.prisma.db.complaint.findFirst({
      where: { id: complaintId, tenantId },
      include: complaintInclude,
    });
    if (!complaint) {
      throw new NotFoundException('Complaint not found');
    }
    return { success: true, data: complaint };
  }

  async listAssignees() {
    const tenantId = TenantContext.requireTenantId();
    const memberships = await this.prisma.db.tenantMembership.findMany({
      where: {
        tenantId,
        role: {
          in: [RoleCode.PG_OWNER, RoleCode.PG_MANAGER, RoleCode.PG_STAFF],
        },
      },
      include: {
        user: {
          select: { id: true, email: true, mobile: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    const data = memberships.map((m) => ({
      userId: m.userId,
      role: m.role,
      email: m.user.email,
      mobile: m.user.mobile,
    }));

    return { success: true, data };
  }

  async updateForTenant(complaintId: string, input: UpdateComplaintInput) {
    const tenantId = TenantContext.requireTenantId();
    const existing = await this.prisma.db.complaint.findFirst({
      where: { id: complaintId, tenantId },
    });
    if (!existing) {
      throw new NotFoundException('Complaint not found');
    }

    if (input.assigneeId) {
      const assignee = await this.prisma.db.tenantMembership.findFirst({
        where: {
          tenantId,
          userId: input.assigneeId,
          role: {
            in: [RoleCode.PG_OWNER, RoleCode.PG_MANAGER, RoleCode.PG_STAFF],
          },
        },
      });
      if (!assignee) {
        throw new BadRequestException('Assignee must be PG staff for this property');
      }
    }

    const data: {
      status?: ComplaintStatus;
      assigneeId?: string | null;
    } = {};

    if (input.status !== undefined) {
      data.status = input.status;
    }
    if (input.assigneeId !== undefined) {
      data.assigneeId = input.assigneeId;
    }
    if (input.status === 'ASSIGNED' && input.assigneeId === undefined && !existing.assigneeId) {
      throw new BadRequestException('Assign a technician before setting status to ASSIGNED');
    }
    if (input.assigneeId && !input.status && existing.status === ComplaintStatus.OPEN) {
      data.status = ComplaintStatus.ASSIGNED;
    }

    const complaint = await this.prisma.db.complaint.update({
      where: { id: complaintId },
      data,
      include: complaintInclude,
    });

    return { success: true, data: complaint };
  }

  async addStaffComment(
    staffUserId: string,
    complaintId: string,
    input: CreateComplaintCommentInput,
  ) {
    const tenantId = TenantContext.requireTenantId();
    const complaint = await this.prisma.db.complaint.findFirst({
      where: { id: complaintId, tenantId },
    });
    if (!complaint) {
      throw new NotFoundException('Complaint not found');
    }

    const comment = await this.prisma.db.complaintComment.create({
      data: {
        tenantId,
        complaintId,
        userId: staffUserId,
        body: input.body,
      },
      include: {
        user: { select: { id: true, email: true, mobile: true } },
      },
    });

    return { success: true, data: comment };
  }
}
