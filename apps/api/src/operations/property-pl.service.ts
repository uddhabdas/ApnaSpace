import { Injectable, NotFoundException } from '@nestjs/common';
import { PaymentStatus } from '@apnaspace/database';
import type {
  PropertyExpenseInput,
  UtilityReadingInput,
} from '@apnaspace/validation';
import { PrismaService } from '../prisma/prisma.service';
import { TenantContext } from '../tenant/tenant-context';

@Injectable()
export class PropertyPlService {
  constructor(private readonly prisma: PrismaService) {}

  async addExpense(input: PropertyExpenseInput) {
    const property = await this.prisma.db.property.findFirst({
      where: { id: input.propertyId },
    });
    if (!property) throw new NotFoundException('Property not found');
    const data = await this.prisma.db.propertyExpense.create({
      data: {
        tenantId: TenantContext.requireTenantId(),
        propertyId: input.propertyId,
        category: input.category,
        amountPaise: input.amountPaise,
        expenseDate: input.expenseDate,
        notes: input.notes,
      },
    });
    return { success: true, data };
  }

  async addUtilityReading(userId: string, input: UtilityReadingInput) {
    const room = await this.prisma.db.room.findFirst({
      where: { id: input.roomId, tenantId: TenantContext.requireTenantId() },
    });
    if (!room) throw new NotFoundException('Room not found');

    const previous = await this.prisma.db.roomUtilityReading.findFirst({
      where: { roomId: input.roomId, meterType: input.meterType },
      orderBy: { readAt: 'desc' },
    });
    const previousReadingValue = previous?.readingValue ?? null;
    const unitsConsumed =
      previousReadingValue != null
        ? Math.max(0, input.readingValue - previousReadingValue)
        : null;
    const rate = input.ratePaisePerUnit ?? 0;
    const totalChargePaise =
      unitsConsumed != null && rate > 0 ? Math.round(unitsConsumed * rate) : null;

    const data = await this.prisma.db.roomUtilityReading.create({
      data: {
        tenantId: TenantContext.requireTenantId(),
        propertyId: input.propertyId,
        roomId: input.roomId,
        meterType: input.meterType,
        readingValue: input.readingValue,
        previousReadingValue: previousReadingValue ?? undefined,
        unitsConsumed: unitsConsumed ?? undefined,
        ratePaisePerUnit: input.ratePaisePerUnit,
        totalChargePaise: totalChargePaise ?? undefined,
        readAt: input.readAt,
        recordedByUserId: userId,
      },
    });
    return { success: true, data };
  }

  async summary(propertyId: string, from: Date, to: Date) {
    const tenantId = TenantContext.requireTenantId();
    const [collections, propertyExpenses, messProcurement, utilityCharges] = await Promise.all([
      this.prisma.db.payment.aggregate({
        where: {
          tenantId,
          status: PaymentStatus.SUCCESS,
          createdAt: { gte: from, lte: to },
        },
        _sum: { amountPaise: true },
      }),
      this.prisma.db.propertyExpense.aggregate({
        where: {
          propertyId,
          expenseDate: { gte: from, lte: to },
        },
        _sum: { amountPaise: true },
      }),
      this.prisma.db.messProcurement.aggregate({
        where: {
          OR: [{ propertyId }, { propertyId: null }],
          expenseDate: { gte: from, lte: to },
        },
        _sum: { amountPaise: true },
      }),
      this.prisma.db.roomUtilityReading.aggregate({
        where: {
          propertyId,
          readAt: { gte: from, lte: to },
        },
        _sum: { totalChargePaise: true },
      }),
    ]);

    const revenuePaise = collections._sum.amountPaise ?? 0;
    const expensePaise =
      (propertyExpenses._sum.amountPaise ?? 0) +
      (messProcurement._sum.amountPaise ?? 0) +
      (utilityCharges._sum.totalChargePaise ?? 0);

    return {
      success: true,
      data: {
        propertyId,
        from,
        to,
        revenuePaise,
        expensePaise,
        netProfitPaise: revenuePaise - expensePaise,
        breakdown: {
          collectionsPaise: revenuePaise,
          propertyExpensesPaise: propertyExpenses._sum.amountPaise ?? 0,
          messProcurementPaise: messProcurement._sum.amountPaise ?? 0,
          utilityChargesPaise: utilityCharges._sum.totalChargePaise ?? 0,
        },
      },
    };
  }
}