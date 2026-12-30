import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TenantContext } from '../tenant/tenant-context';

@Injectable()
export class OperationsService {
  constructor(private readonly prisma: PrismaService) {}

  // --- Mess / Meal Plans & Menus ---
  async listMealPlans() {
    const data = await this.prisma.db.mealPlan.findMany({
      include: { menus: true },
    });
    return { success: true, data };
  }

  async createMealPlan(input: { name: string; pricePaise: number }) {
    const tenantId = TenantContext.requireTenantId();
    const data = await this.prisma.db.mealPlan.create({
      data: { tenantId, name: input.name, pricePaise: input.pricePaise },
    });
    return { success: true, data };
  }

  async upsertMenu(input: { mealPlanId: string; dayOfWeek: number; meal: string; items: string }) {
    const tenantId = TenantContext.requireTenantId();
    const data = await this.prisma.db.menu.create({
      data: {
        tenantId,
        mealPlanId: input.mealPlanId,
        dayOfWeek: input.dayOfWeek,
        meal: input.meal,
        items: input.items,
      },
    });
    return { success: true, data };
  }

  async listMealAttendance(dateStr?: string) {
    const date = dateStr ? new Date(dateStr) : new Date();
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    const data = await this.prisma.db.mealAttendance.findMany({
      where: { date: { gte: start, lt: end } },
      include: { resident: { include: { profile: true } } },
    });
    return { success: true, data };
  }

  async markMealAttendance(input: { residentId: string; date: string; meal: string; present: boolean }) {
    const tenantId = TenantContext.requireTenantId();
    const data = await this.prisma.db.mealAttendance.create({
      data: {
        tenantId,
        residentId: input.residentId,
        date: new Date(input.date),
        meal: input.meal,
        present: input.present,
      },
    });
    return { success: true, data };
  }

  // --- Visitors & Leave / Gate Pass ---
  async listVisitors() {
    const data = await this.prisma.db.visitor.findMany({
      orderBy: { visitedAt: 'desc' },
      take: 100,
    });
    return { success: true, data };
  }

  async createVisitor(input: { name: string; phone?: string; notes?: string }) {
    const tenantId = TenantContext.requireTenantId();
    const data = await this.prisma.db.visitor.create({
      data: {
        tenantId,
        name: input.name,
        phone: input.phone,
        visitedAt: new Date(),
        notes: input.notes,
      },
    });
    return { success: true, data };
  }

  async listLeaveRequests(residentId?: string) {
    const data = await this.prisma.db.leaveRequest.findMany({
      where: residentId ? { residentId } : undefined,
      include: { resident: { include: { profile: true } } },
      orderBy: { fromDate: 'desc' },
    });
    return { success: true, data };
  }

  async createLeaveRequest(input: { residentId: string; fromDate: string; toDate: string; reason?: string }) {
    const tenantId = TenantContext.requireTenantId();
    const data = await this.prisma.db.leaveRequest.create({
      data: {
        tenantId,
        residentId: input.residentId,
        fromDate: new Date(input.fromDate),
        toDate: new Date(input.toDate),
        reason: input.reason,
        status: 'REQUESTED',
      },
    });
    return { success: true, data };
  }

  async updateLeaveStatus(id: string, status: 'APPROVED' | 'REJECTED') {
    const existing = await this.prisma.db.leaveRequest.findFirst({ where: { id } });
    if (!existing) throw new NotFoundException('Leave request not found');
    const data = await this.prisma.db.leaveRequest.update({
      where: { id },
      data: { status },
    });
    return { success: true, data };
  }

  // --- Maintenance Requests ---
  async listMaintenance() {
    const data = await this.prisma.db.maintenanceRequest.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return { success: true, data };
  }

  async createMaintenance(input: { title: string; description: string }) {
    const tenantId = TenantContext.requireTenantId();
    const data = await this.prisma.db.maintenanceRequest.create({
      data: {
        tenantId,
        title: input.title,
        description: input.description,
        status: 'OPEN',
      },
    });
    return { success: true, data };
  }

  async updateMaintenanceStatus(id: string, status: string) {
    const existing = await this.prisma.db.maintenanceRequest.findFirst({ where: { id } });
    if (!existing) throw new NotFoundException('Maintenance request not found');
    const data = await this.prisma.db.maintenanceRequest.update({
      where: { id },
      data: { status },
    });
    return { success: true, data };
  }

  // --- Digital Agreements ---
  async listAgreements(stayId?: string) {
    const data = await this.prisma.db.agreement.findMany({
      where: stayId ? { stayId } : undefined,
      include: { stay: { include: { resident: { include: { profile: true } } } }, template: true },
      orderBy: { createdAt: 'desc' },
    });
    return { success: true, data };
  }

  async createAgreement(input: { stayId: string; templateId?: string; storageKey?: string }) {
    const tenantId = TenantContext.requireTenantId();
    const data = await this.prisma.db.agreement.create({
      data: {
        tenantId,
        stayId: input.stayId,
        templateId: input.templateId,
        storageKey: input.storageKey,
        status: 'SENT',
      },
    });
    return { success: true, data };
  }

  async signAgreement(id: string) {
    const existing = await this.prisma.db.agreement.findFirst({ where: { id } });
    if (!existing) throw new NotFoundException('Agreement not found');
    const data = await this.prisma.db.agreement.update({
      where: { id },
      data: { status: 'SIGNED', signedAt: new Date() },
    });
    return { success: true, data };
  }
}
