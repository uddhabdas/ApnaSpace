import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { CreateCouponInput, UpdateCouponInput } from '@apnaspace/validation';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class CouponsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async listCoupons() {
    return (this.prisma.raw as any).coupon.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { redemptions: true },
        },
      },
    });
  }

  async getCouponById(id: string) {
    const coupon = await (this.prisma.raw as any).coupon.findUnique({
      where: { id },
      include: { redemptions: true },
    });
    if (!coupon) throw new NotFoundException('Coupon not found');
    return coupon;
  }

  async createCoupon(input: CreateCouponInput) {
    const code = input.code.trim().toUpperCase();
    const existing = await (this.prisma.raw as any).coupon.findUnique({
      where: { code },
    });
    if (existing) {
      throw new ConflictException(`Coupon code '${code}' already exists`);
    }

    const couponType = input.type ?? input.discountType;
    const couponValue = input.value ?? input.discountValue;
    if (!couponType || couponValue === undefined) {
      throw new BadRequestException('Coupon type and value are required');
    }

    const coupon = await (this.prisma.raw as any).coupon.create({
      data: {
        code,
        type: couponType,
        value: couponValue,
        validFrom: input.validFrom ? new Date(input.validFrom) : new Date(),
        validUntil: input.validUntil ? new Date(input.validUntil) : new Date(Date.now() + 365 * 24 * 3600 * 1000),
        maxRedemptions: input.maxRedemptions ?? 100,
        active: input.active ?? true,
        applicablePlanIds: input.applicablePlanIds ?? undefined,
      },
    });

    await this.audit.log({
      action: 'COUPON_CREATED',
      entityType: 'Coupon',
      entityId: coupon.id,
      metadata: { code: coupon.code, value: coupon.value, type: coupon.type },
    });

    return coupon;
  }

  async updateCoupon(id: string, input: UpdateCouponInput) {
    await this.getCouponById(id);

    const updated = await (this.prisma.raw as any).coupon.update({
      where: { id },
      data: {
        ...(input.type !== undefined ? { type: input.type } : {}),
        ...(input.value !== undefined ? { value: input.value } : {}),
        ...(input.validFrom !== undefined ? { validFrom: new Date(input.validFrom) } : {}),
        ...(input.validUntil !== undefined ? { validUntil: new Date(input.validUntil) } : {}),
        ...(input.maxRedemptions !== undefined ? { maxRedemptions: input.maxRedemptions } : {}),
        ...(input.active !== undefined ? { active: input.active } : {}),
        ...(input.applicablePlanIds !== undefined ? { applicablePlanIds: input.applicablePlanIds } : {}),
      },
    });

    return updated;
  }

  async validateCoupon(code: string, planId?: string, tenantId?: string) {
    const cleanCode = code.trim().toUpperCase();
    const coupon = await (this.prisma.raw as any).coupon.findUnique({
      where: { code: cleanCode },
    });

    if (!coupon) {
      throw new NotFoundException(`Coupon code '${cleanCode}' is invalid`);
    }

    if (!coupon.active) {
      throw new BadRequestException('This coupon has been deactivated');
    }

    const now = new Date();
    if (now < new Date(coupon.validFrom)) {
      throw new BadRequestException('This coupon is not yet active');
    }
    if (now > new Date(coupon.validUntil)) {
      throw new BadRequestException('This coupon has expired');
    }

    if (coupon.currentRedemptions >= coupon.maxRedemptions) {
      throw new BadRequestException('This coupon has reached maximum redemption limit');
    }

    if (
      planId &&
      coupon.applicablePlanIds &&
      Array.isArray(coupon.applicablePlanIds) &&
      coupon.applicablePlanIds.length > 0
    ) {
      if (!coupon.applicablePlanIds.includes(planId)) {
        throw new BadRequestException('This coupon is not applicable to the selected plan');
      }
    }

    if (tenantId) {
      const alreadyRedeemed = await (this.prisma.raw as any).couponRedemption.findFirst({
        where: { couponId: coupon.id, tenantId },
      });
      if (alreadyRedeemed) {
        throw new BadRequestException('This coupon has already been redeemed for your account');
      }
    }

    return {
      valid: true,
      coupon: {
        id: coupon.id,
        code: coupon.code,
        type: coupon.type,
        value: coupon.value,
      },
    };
  }

  calculateDiscount(coupon: { type: 'PERCENTAGE' | 'FIXED'; value: number }, subtotalPaise: number): number {
    if (coupon.type === 'PERCENTAGE') {
      const pct = Math.min(100, Math.max(0, coupon.value));
      return Math.round((subtotalPaise * pct) / 100);
    } else {
      // FIXED paise
      return Math.min(subtotalPaise, coupon.value);
    }
  }
}
