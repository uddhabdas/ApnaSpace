import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type {
  MealAttendanceInput,
  MessOptInInput,
  MessProcurementInput,
  UpsertMenuInput,
} from '@apnaspace/validation';
import { PrismaService } from '../prisma/prisma.service';
import { TenantContext } from '../tenant/tenant-context';

@Injectable()
export class MessService {
  constructor(private readonly prisma: PrismaService) {}

  async listMealPlans() {
    const data = await this.prisma.db.mealPlan.findMany({
      include: { menus: { orderBy: [{ dayOfWeek: 'asc' }, { meal: 'asc' }] } },
    });
    return { success: true, data };
  }

  async ensureDefaultPlan() {
    const existing = await this.prisma.db.mealPlan.findFirst();
    if (existing) return { success: true, data: existing };
    const data = await this.prisma.db.mealPlan.create({
      data: {
        tenantId: TenantContext.requireTenantId(),
        name: 'Standard Mess',
        pricePaise: 0,
      },
    });
    return { success: true, data };
  }

  async upsertMenu(input: UpsertMenuInput) {
    const existing = await this.prisma.db.menu.findFirst({
      where: {
        mealPlanId: input.mealPlanId,
        dayOfWeek: input.dayOfWeek,
        meal: input.meal,
      },
    });
    if (existing) {
      const data = await this.prisma.db.menu.update({
        where: { id: existing.id },
        data: { items: input.items },
      });
      return { success: true, data };
    }
    const data = await this.prisma.db.menu.create({
      data: {
        tenantId: TenantContext.requireTenantId(),
        mealPlanId: input.mealPlanId,
        dayOfWeek: input.dayOfWeek,
        meal: input.meal,
        items: input.items,
      },
    });
    return { success: true, data };
  }

  async recordAttendance(input: MealAttendanceInput) {
    const resident = await this.prisma.db.resident.findFirst({
      where: { id: input.residentId },
      include: { messPreference: true },
    });
    if (!resident) throw new NotFoundException('Resident not found');
    if (resident.messPreference && !resident.messPreference.optedIn) {
      throw new BadRequestException('Resident has opted out of mess for this period');
    }

    const dateOnly = new Date(input.date);
    dateOnly.setHours(0, 0, 0, 0);
    const existing = await this.prisma.db.mealAttendance.findFirst({
      where: {
        residentId: input.residentId,
        date: dateOnly,
        meal: input.meal,
      },
    });
    if (existing) {
      const data = await this.prisma.db.mealAttendance.update({
        where: { id: existing.id },
        data: { present: input.present },
      });
      return { success: true, data, meta: { updated: true } };
    }
    const data = await this.prisma.db.mealAttendance.create({
      data: {
        tenantId: TenantContext.requireTenantId(),
        residentId: input.residentId,
        date: dateOnly,
        meal: input.meal,
        present: input.present,
      },
    });
    return { success: true, data, meta: { created: true } };
  }

  async listAttendance(date?: Date) {
    const day = date ?? new Date();
    day.setHours(0, 0, 0, 0);
    const data = await this.prisma.db.mealAttendance.findMany({
      where: { date: day },
      include: {
        resident: {
          select: {
            id: true,
            mobile: true,
            profile: { select: { fullName: true } },
          },
        },
      },
      orderBy: { meal: 'asc' },
    });
    return { success: true, data };
  }

  async addProcurement(userId: string, input: MessProcurementInput) {
    const data = await this.prisma.db.messProcurement.create({
      data: {
        tenantId: TenantContext.requireTenantId(),
        propertyId: input.propertyId,
        expenseDate: input.expenseDate,
        amountPaise: input.amountPaise,
        category: input.category,
        notes: input.notes,
        recordedByUserId: userId,
      },
    });
    return { success: true, data };
  }

  async listProcurement(from?: Date, to?: Date) {
    const where =
      from && to
        ? { expenseDate: { gte: from, lte: to } }
        : {};
    const data = await this.prisma.db.messProcurement.findMany({
      where,
      orderBy: { expenseDate: 'desc' },
      take: 100,
    });
    return { success: true, data };
  }

  async setMyMessOptIn(userId: string, input: MessOptInInput) {
    const resident = await this.prisma.db.resident.findFirst({ where: { userId } });
    if (!resident) throw new NotFoundException('Resident not found');
    const data = await this.prisma.db.residentMessPreference.upsert({
      where: { residentId: resident.id },
      create: {
        tenantId: resident.tenantId,
        residentId: resident.id,
        optedIn: input.optedIn,
      },
      update: { optedIn: input.optedIn },
    });
    return { success: true, data };
  }

  async getMyMessOptIn(userId: string) {
    const resident = await this.prisma.db.resident.findFirst({
      where: { userId },
      include: { messPreference: true },
    });
    if (!resident) throw new NotFoundException('Resident not found');
    return {
      success: true,
      data: { optedIn: resident.messPreference?.optedIn ?? true },
    };
  }
}