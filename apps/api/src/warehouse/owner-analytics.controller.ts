import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { TenantContext } from '../tenant/tenant-context';
import { PrismaService } from '../prisma/prisma.service';
import { DataQualityService } from './data-quality.service';
import { AnomalyDetectionService } from './anomaly-detection.service';
import { WarehouseIngestService } from './warehouse-ingest.service';

@ApiTags('owner-analytics')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('PG_OWNER', 'PG_MANAGER')
@Controller('owner/analytics')
export class OwnerAnalyticsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly dq: DataQualityService,
    private readonly anomalies: AnomalyDetectionService,
    private readonly ingest: WarehouseIngestService,
  ) {}

  /**
   * Bed Occupancy Analytics & Mart Trends
   */
  @Get('occupancy')
  async getOccupancyAnalytics() {
    const tenantId = TenantContext.requireTenantId();

    // 1. Current Bed Distribution
    const [totalBeds, occupiedBeds, availableBeds, maintenanceBeds] = await Promise.all([
      (this.prisma.raw as any).bed.count({ where: { tenantId } }),
      (this.prisma.raw as any).bed.count({ where: { tenantId, status: 'OCCUPIED' } }),
      (this.prisma.raw as any).bed.count({ where: { tenantId, status: 'AVAILABLE' } }),
      (this.prisma.raw as any).bed.count({ where: { tenantId, status: 'MAINTENANCE' } }),
    ]);

    const occupancyRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

    // 2. Trailing 30-Day Daily Occupancy Mart Data
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const dailyFacts = await (this.prisma.raw as any).factOccupancyDaily.findMany({
      where: { tenantId, date: { gte: thirtyDaysAgo } },
      orderBy: { date: 'asc' },
    });

    // Group by date
    const dailyMap = new Map<string, { occupied: number; total: number }>();
    for (const f of dailyFacts) {
      const dKey = f.date.toISOString().split('T')[0];
      const entry = dailyMap.get(dKey) || { occupied: 0, total: 0 };
      entry.total++;
      if (f.isOccupied) entry.occupied++;
      dailyMap.set(dKey, entry);
    }

    const timeline = Array.from(dailyMap.entries()).map(([date, counts]) => ({
      date,
      occupiedCount: counts.occupied,
      totalBeds: counts.total,
      occupancyRate: counts.total > 0 ? Math.round((counts.occupied / counts.total) * 100) : 0,
    }));

    // 3. Active Occupancy Anomaly Signals
    const activeSignals = await (this.prisma.raw as any).anomalySignal.findMany({
      where: { tenantId, signalType: 'OCCUPANCY_DROP', resolved: false },
    });

    return {
      success: true,
      data: {
        summary: {
          totalBeds,
          occupiedBeds,
          availableBeds,
          maintenanceBeds,
          occupancyRate,
        },
        timeline,
        activeSignals,
      },
    };
  }

  /**
   * Cashflow & Collections vs Invoices Mart Analytics
   */
  @Get('collections')
  async getCollectionsAnalytics() {
    const tenantId = TenantContext.requireTenantId();
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [invoicesAgg, paymentsAgg, paymentsTimeline] = await Promise.all([
      (this.prisma.raw as any).factInvoiceIssued.aggregate({
        where: { tenantId, issuedAt: { gte: thirtyDaysAgo } },
        _sum: { totalAmount: true },
        _count: { id: true },
      }),
      (this.prisma.raw as any).factPayment.aggregate({
        where: { tenantId, verifiedAt: { gte: thirtyDaysAgo }, status: 'SUCCESS' },
        _sum: { amount: true },
        _count: { id: true },
      }),
      (this.prisma.raw as any).factPayment.findMany({
        where: { tenantId, verifiedAt: { gte: thirtyDaysAgo }, status: 'SUCCESS' },
        orderBy: { verifiedAt: 'asc' },
        take: 100,
      }),
    ]);

    const totalBilledPaise = Number(invoicesAgg._sum.totalAmount || 0);
    const totalCollectedPaise = Number(paymentsAgg._sum.amount || 0);
    const collectionRate =
      totalBilledPaise > 0 ? Math.round((totalCollectedPaise / totalBilledPaise) * 100) : 100;
    const gapPaise = Math.max(0, totalBilledPaise - totalCollectedPaise);

    const activeSignals = await (this.prisma.raw as any).anomalySignal.findMany({
      where: {
        tenantId,
        signalType: { in: ['COLLECTION_GAP', 'OVERDUE_CLUSTER'] },
        resolved: false,
      },
    });

    return {
      success: true,
      data: {
        summary: {
          totalBilledPaise,
          totalCollectedPaise,
          totalBilledRupees: Math.round(totalBilledPaise / 100),
          totalCollectedRupees: Math.round(totalCollectedPaise / 100),
          gapRupees: Math.round(gapPaise / 100),
          collectionRate,
          invoicesCount: invoicesAgg._count.id || 0,
          paymentsCount: paymentsAgg._count.id || 0,
        },
        activeSignals,
      },
    };
  }

  /**
   * Anomaly Signals feed for Owner dashboard
   */
  @Get('anomalies')
  async getAnomalies() {
    const tenantId = TenantContext.requireTenantId();
    // Run evaluation to catch any freshly triggered signals
    await this.anomalies.evaluateTenantAnomalies(tenantId);
    const signals = await this.anomalies.listActiveSignals(tenantId);
    return { success: true, data: signals };
  }

  /**
   * Resolve an anomaly with optional operator notes
   */
  @Patch('anomalies/:id/resolve')
  async resolveAnomaly(
    @Param('id') id: string,
    @Body('notes') notes?: string,
  ) {
    const tenantId = TenantContext.requireTenantId();
    const updated = await this.anomalies.resolveSignal(tenantId, id, notes);
    return { success: true, data: updated };
  }

  /**
   * Data Quality Reconciliation status proving agreement between warehouse and OLTP
   */
  @Get('reconciliation')
  async getReconciliationStatus() {
    const tenantId = TenantContext.requireTenantId();
    const [money, beds] = await Promise.all([
      this.dq.reconcileMoney(tenantId),
      this.dq.reconcileBeds(tenantId),
    ]);

    const reconciled = money.passed && beds.passed;

    return {
      success: true,
      data: {
        reconciled,
        moneyCheck: money,
        bedCheck: beds,
        reconciledAt: new Date(),
      },
    };
  }
}

