import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { getEnv } from '@apnaspace/config';
import type { CreateVisitorInput } from '@apnaspace/validation';
import { PrismaService } from '../prisma/prisma.service';
import { TenantContext } from '../tenant/tenant-context';

@Injectable()
export class VisitorsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(status?: string) {
    const data = await this.prisma.db.visitor.findMany({
      where: status ? { status } : {},
      orderBy: { visitedAt: 'desc' },
      include: {
        hostResident: {
          select: {
            id: true,
            mobile: true,
            profile: { select: { fullName: true } },
          },
        },
        property: { select: { id: true, name: true } },
      },
      take: 100,
    });
    return { success: true, data };
  }

  async create(input: CreateVisitorInput) {
    const qrToken = randomBytes(16).toString('hex');
    const data = await this.prisma.db.visitor.create({
      data: {
        tenantId: TenantContext.requireTenantId(),
        propertyId: input.propertyId,
        hostResidentId: input.hostResidentId,
        name: input.name,
        phone: input.phone,
        purpose: input.purpose,
        visitedAt: input.visitedAt,
        notes: input.notes,
        status: 'EXPECTED',
        qrToken,
      },
    });
    const appUrl = getEnv().APP_URL ?? getEnv().WEB_ORIGIN.split(',')[0];
    return {
      success: true,
      data: {
        ...data,
        qrPassUrl: `${appUrl}/visitor-pass/${qrToken}`,
      },
    };
  }

  async getPublicByToken(qrToken: string) {
    const visitor = await this.prisma.raw.visitor.findFirst({
      where: { qrToken },
      select: {
        name: true,
        status: true,
        visitedAt: true,
        purpose: true,
        checkedInAt: true,
        checkedOutAt: true,
      },
    });
    if (!visitor) throw new NotFoundException('Visitor pass not found');
    return { success: true, data: visitor };
  }

  async getByToken(qrToken: string) {
    const visitor = await this.prisma.db.visitor.findFirst({
      where: { qrToken },
      include: {
        property: { select: { name: true } },
        hostResident: { select: { profile: { select: { fullName: true } } } },
      },
    });
    if (!visitor) throw new NotFoundException('Visitor pass not found');
    return { success: true, data: visitor };
  }

  async checkIn(qrToken: string) {
    const visitor = await this.requireByToken(qrToken);
    if (visitor.status === 'CHECKED_IN') {
      throw new BadRequestException('Visitor already checked in');
    }
    const data = await this.prisma.db.visitor.update({
      where: { id: visitor.id },
      data: { status: 'CHECKED_IN', checkedInAt: new Date() },
    });
    return { success: true, data };
  }

  async checkOut(qrToken: string) {
    const visitor = await this.requireByToken(qrToken);
    if (visitor.status !== 'CHECKED_IN') {
      throw new BadRequestException('Visitor is not checked in');
    }
    const data = await this.prisma.db.visitor.update({
      where: { id: visitor.id },
      data: { status: 'CHECKED_OUT', checkedOutAt: new Date() },
    });
    return { success: true, data };
  }

  private async requireByToken(qrToken: string) {
    const visitor = await this.prisma.db.visitor.findFirst({ where: { qrToken } });
    if (!visitor) throw new NotFoundException('Visitor pass not found');
    return visitor;
  }
}