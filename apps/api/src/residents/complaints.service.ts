import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ComplaintStatus } from '@apnaspace/database';
import type {
  CreateComplaintCommentInput,
  CreateComplaintInput,
} from '@apnaspace/validation';
import { PrismaService } from '../prisma/prisma.service';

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
}
