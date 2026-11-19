import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { CreatePlanInput, UpdatePlanInput } from '@apnaspace/validation';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class PlansService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private formatPlan(plan: any) {
    if (!plan) return plan;
    const entitlements = (plan.entitlements || []).map((ent: any) => ({
      ...ent,
      numericValue: ent.intValue ?? null,
      booleanValue: ent.boolValue ?? null,
      stringValue: ent.stringValue ?? null,
    }));

    return {
      ...plan,
      code: plan.slug ? plan.slug.toUpperCase() : '',
      priceMonthlyPaise: plan.monthlyPricePaise,
      priceAnnualPaise: plan.yearlyPricePaise,
      isActive: plan.active,
      isCustom: plan.slug ? !['STARTER', 'GROWTH', 'PROFESSIONAL', 'ENTERPRISE'].includes(plan.slug.toUpperCase()) : false,
      entitlements,
    };
  }

  async listPlans(includeInactive = false) {
    const where = includeInactive ? {} : { active: true };
    const plans = await (this.prisma.raw as any).subscriptionPlan.findMany({
      where,
      orderBy: { displayOrder: 'asc' },
      include: {
        entitlements: true,
      },
    });
    return plans.map((p: any) => this.formatPlan(p));
  }

  async getPlanById(id: string) {
    const plan = await (this.prisma.raw as any).subscriptionPlan.findUnique({
      where: { id },
      include: { entitlements: true },
    });
    if (!plan) throw new NotFoundException('Subscription plan not found');
    return this.formatPlan(plan);
  }

  async getPlanBySlug(slug: string) {
    const plan = await (this.prisma.raw as any).subscriptionPlan.findUnique({
      where: { slug },
      include: { entitlements: true },
    });
    if (!plan) throw new NotFoundException(`Plan with slug '${slug}' not found`);
    return this.formatPlan(plan);
  }

  async createPlan(input: CreatePlanInput, actorUserId?: string) {
    const existing = await (this.prisma.raw as any).subscriptionPlan.findUnique({
      where: { slug: input.slug },
    });
    if (existing) {
      throw new ConflictException(`Plan slug '${input.slug}' already exists`);
    }

    const plan = await this.prisma.raw.$transaction(async (tx: any) => {
      const created = await tx.subscriptionPlan.create({
        data: {
          name: input.name,
          slug: input.slug,
          description: input.description,
          monthlyPricePaise: input.monthlyPricePaise,
          yearlyPricePaise: input.yearlyPricePaise,
          currency: input.currency ?? 'INR',
          displayOrder: input.displayOrder ?? 0,
          trialDays: input.trialDays ?? 14,
          active: input.active ?? true,
        },
      });

      if (input.entitlements && input.entitlements.length > 0) {
        for (const ent of input.entitlements) {
          await tx.planEntitlement.create({
            data: {
              planId: created.id,
              featureKey: ent.featureKey,
              valueType: ent.valueType,
              intValue: ent.intValue,
              boolValue: ent.boolValue,
            },
          });
        }
      }

      return tx.subscriptionPlan.findUnique({
        where: { id: created.id },
        include: { entitlements: true },
      });
    });

    await this.audit.log({
      action: 'PLAN_CREATED',
      entityType: 'SubscriptionPlan',
      entityId: plan.id,
      metadata: { slug: plan.slug, name: plan.name },
    });

    return this.formatPlan(plan);
  }

  async updatePlan(id: string, input: UpdatePlanInput, actorUserId?: string) {
    const existing = await this.getPlanById(id);

    const updated = await this.prisma.raw.$transaction(async (tx: any) => {
      const plan = await tx.subscriptionPlan.update({
        where: { id },
        data: {
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.description !== undefined ? { description: input.description } : {}),
          ...(input.monthlyPricePaise !== undefined ? { monthlyPricePaise: input.monthlyPricePaise } : {}),
          ...(input.yearlyPricePaise !== undefined ? { yearlyPricePaise: input.yearlyPricePaise } : {}),
          ...(input.currency !== undefined ? { currency: input.currency } : {}),
          ...(input.displayOrder !== undefined ? { displayOrder: input.displayOrder } : {}),
          ...(input.trialDays !== undefined ? { trialDays: input.trialDays } : {}),
          ...(input.active !== undefined ? { active: input.active } : {}),
        },
      });

      if (input.entitlements) {
        for (const ent of input.entitlements) {
          await tx.planEntitlement.upsert({
            where: {
              planId_featureKey: {
                planId: id,
                featureKey: ent.featureKey,
              },
            },
            create: {
              planId: id,
              featureKey: ent.featureKey,
              valueType: ent.valueType,
              intValue: ent.intValue,
              boolValue: ent.boolValue,
            },
            update: {
              valueType: ent.valueType,
              intValue: ent.intValue,
              boolValue: ent.boolValue,
            },
          });
        }
      }

      return tx.subscriptionPlan.findUnique({
        where: { id },
        include: { entitlements: true },
      });
    });

    await this.audit.log({
      action: 'PLAN_UPDATED',
      entityType: 'SubscriptionPlan',
      entityId: updated.id,
      metadata: { slug: updated.slug, name: updated.name },
    });

    return this.formatPlan(updated);
  }

  async deactivatePlan(id: string, actorUserId?: string) {
    const plan = await this.getPlanById(id);

    // Soft deactivation ensures historical subscriptions are never corrupted
    const updated = await (this.prisma.raw as any).subscriptionPlan.update({
      where: { id },
      data: { active: false },
    });

    await this.audit.log({
      action: 'PLAN_DEACTIVATED',
      entityType: 'SubscriptionPlan',
      entityId: plan.id,
      metadata: { slug: plan.slug },
    });

    return this.formatPlan(updated);
  }
}
