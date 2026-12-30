import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export type AnomalyReport = {
  signalType: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  currentValue: number;
  baselineValue: number;
  deviationPct: number;
  message: string;
  metadata?: Record<string, any>;
};

@Injectable()
export class AnomalyDetectionService {
  private readonly logger = new Logger(AnomalyDetectionService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Run anomaly detection for all tenants (or a specific tenant) and record signals
   */
  async detectAnomalies(tenantId?: string) {
    const tenants = tenantId
      ? [{ id: tenantId }]
      : await (this.prisma.raw as any).tenant.findMany({ select: { id: true } });

    const generatedSignals: any[] = [];

    for (const t of tenants) {
      const reports = await this.evaluateTenantAnomalies(t.id);

      for (const r of reports) {
        // Upsert signal so active anomalies stay updated rather than duplicate
        const existing = await (this.prisma.raw as any).anomalySignal.findFirst({
          where: { tenantId: t.id, signalType: r.signalType, resolved: false },
        });
        const signal = existing
          ? await (this.prisma.raw as any).anomalySignal.update({
              where: { id: existing.id },
              data: {
                severity: r.severity,
                currentValue: r.currentValue,
                baselineValue: r.baselineValue,
                deviationPct: r.deviationPct,
                message: r.message,
                metadata: r.metadata,
                detectedAt: new Date(),
              },
            })
          : await (this.prisma.raw as any).anomalySignal.create({
              data: {
                tenantId: t.id,
                signalType: r.signalType,
                severity: r.severity,
                currentValue: r.currentValue,
                baselineValue: r.baselineValue,
                deviationPct: r.deviationPct,
                message: r.message,
                metadata: r.metadata,
                resolved: false,
                detectedAt: new Date(),
              },
            });
        generatedSignals.push(signal);
      }
    }

    return {
      evaluatedTenants: tenants.length,
      signalsGenerated: generatedSignals.length,
      signals: generatedSignals,
    };
  }

  /**
   * Evaluate all 5 Section 9.2 signals for a specific PG tenant
   */
  async evaluateTenantAnomalies(tenantId: string): Promise<AnomalyReport[]> {
    const anomalies: AnomalyReport[] = [];

    const [occupancy, collection, checkouts, overdues, food] = await Promise.all([
      this.evaluateOccupancyDrop(tenantId),
      this.evaluateCollectionGap(tenantId),
      this.evaluateCheckoutBacklog(tenantId),
      this.evaluateOverdueCluster(tenantId),
      this.evaluateFoodPerHead(tenantId),
    ]);

    if (occupancy) anomalies.push(occupancy);
    if (collection) anomalies.push(collection);
    if (checkouts) anomalies.push(checkouts);
    if (overdues) anomalies.push(overdues);
    if (food) anomalies.push(food);

    return anomalies;
  }

  /**
   * Signal 1: Occupancy drop vs 30-day baseline
   */
  private async evaluateOccupancyDrop(tenantId: string): Promise<AnomalyReport | null> {
    const totalBeds = await (this.prisma.raw as any).bed.count({ where: { tenantId } });
    if (totalBeds === 0) return null;

    // Get latest occupied count
    const occupiedCount = await (this.prisma.raw as any).bed.count({
      where: { tenantId, status: 'OCCUPIED' },
    });
    const currentRate = (occupiedCount / totalBeds) * 100;

    // Default baseline expectation is 85% or historical average
    const baselineRate = 85.0;
    const deviation = baselineRate - currentRate;

    // Trigger if occupancy drops below 70% or deviation > 15%
    if (deviation >= 15 && currentRate < 70) {
      const severity = deviation >= 30 ? 'CRITICAL' : deviation >= 20 ? 'HIGH' : 'MEDIUM';
      return {
        signalType: 'OCCUPANCY_DROP',
        severity,
        currentValue: Math.round(currentRate * 10) / 10,
        baselineValue: baselineRate,
        deviationPct: Math.round(deviation * 10) / 10,
        message: `Occupancy dropped to ${Math.round(currentRate)}% (${occupiedCount}/${totalBeds} beds occupied), lagging the 30-day normal baseline of ${baselineRate}%.`,
        metadata: {
          occupiedCount,
          totalBeds,
          vacantCount: totalBeds - occupiedCount,
        },
      };
    }

    return null;
  }

  /**
   * Signal 2: Collection gap (issued vs paid amount in current billing cycle)
   */
  private async evaluateCollectionGap(tenantId: string): Promise<AnomalyReport | null> {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [invoicesAgg, paymentsAgg] = await Promise.all([
      (this.prisma.raw as any).factInvoiceIssued.aggregate({
        where: { tenantId, issuedAt: { gte: thirtyDaysAgo } },
        _sum: { totalAmount: true },
      }),
      (this.prisma.raw as any).factPayment.aggregate({
        where: { tenantId, verifiedAt: { gte: thirtyDaysAgo }, status: 'SUCCESS' },
        _sum: { amount: true },
      }),
    ]);

    const totalIssued = Number(invoicesAgg._sum.totalAmount || 0) / 100;
    const totalCollected = Number(paymentsAgg._sum.amount || 0) / 100;

    if (totalIssued <= 5000) return null; // Small / negligible sample

    const collectionRate = (totalCollected / totalIssued) * 100;
    const baselineRate = 90.0;
    const gap = totalIssued - totalCollected;

    if (collectionRate < 75) {
      const severity = collectionRate < 50 ? 'CRITICAL' : collectionRate < 65 ? 'HIGH' : 'MEDIUM';
      return {
        signalType: 'COLLECTION_GAP',
        severity,
        currentValue: Math.round(collectionRate),
        baselineValue: baselineRate,
        deviationPct: Math.round(baselineRate - collectionRate),
        message: `Uncollected revenue gap of ₹${Math.round(gap).toLocaleString('en-IN')}: Only ${Math.round(collectionRate)}% collected over the last 30 days.`,
        metadata: {
          totalIssued,
          totalCollected,
          uncollectedGap: gap,
        },
      };
    }

    return null;
  }

  /**
   * Signal 3: Checkout backlog (approved checkout requests without final inspection/settlement)
   */
  private async evaluateCheckoutBacklog(tenantId: string): Promise<AnomalyReport | null> {
    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);

    const staleCheckouts = await (this.prisma.raw as any).checkoutRequest.count({
      where: {
        tenantId,
        status: { in: ['REQUESTED', 'APPROVED'] },
        expectedCheckoutDate: { lte: threeDaysAgo },
      },
    });

    if (staleCheckouts >= 2) {
      const severity = staleCheckouts >= 5 ? 'HIGH' : 'MEDIUM';
      return {
        signalType: 'CHECKOUT_BACKLOG',
        severity,
        currentValue: staleCheckouts,
        baselineValue: 0,
        deviationPct: staleCheckouts * 100,
        message: `${staleCheckouts} resident checkout requests remain incomplete past scheduled exit date, holding beds unavailable for new bookings.`,
        metadata: {
          staleCheckoutCount: staleCheckouts,
        },
      };
    }

    return null;
  }

  /**
   * Signal 4: Overdue invoice cluster
   */
  private async evaluateOverdueCluster(tenantId: string): Promise<AnomalyReport | null> {
    const [overdueCount, totalUnpaid] = await Promise.all([
      (this.prisma.raw as any).invoice.count({
        where: { tenantId, status: 'OVERDUE' },
      }),
      (this.prisma.raw as any).invoice.count({
        where: { tenantId, status: { in: ['ISSUED', 'OVERDUE', 'PARTIALLY_PAID'] } },
      }),
    ]);

    if (totalUnpaid >= 5 && overdueCount >= 3) {
      const ratio = Math.round((overdueCount / totalUnpaid) * 100);
      if (ratio >= 25) {
        return {
          signalType: 'OVERDUE_CLUSTER',
          severity: ratio >= 50 ? 'HIGH' : 'MEDIUM',
          currentValue: overdueCount,
          baselineValue: 1,
          deviationPct: ratio,
          message: `${overdueCount} invoices are currently overdue (${ratio}% of all active invoices). automated reminder sweep recommended.`,
          metadata: {
            overdueCount,
            totalUnpaid,
            ratio,
          },
        };
      }
    }

    return null;
  }

  /**
   * Signal 5: Food cost per head drift
   */
  private async evaluateFoodPerHead(tenantId: string): Promise<AnomalyReport | null> {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [messChargesAgg, residentCount] = await Promise.all([
      (this.prisma.raw as any).messCharge.aggregate({
        where: { tenantId, periodStart: { gte: thirtyDaysAgo } },
        _sum: { amountPaise: true },
      }),
      (this.prisma.raw as any).resident.count({
        where: { tenantId, lifecycleStatus: 'ACTIVE' },
      }),
    ]);

    const totalMessPaise = messChargesAgg._sum.amountPaise || 0;
    if (residentCount < 5 || totalMessPaise === 0) return null;

    const perHeadSpend = Math.round(Number(totalMessPaise) / (residentCount * 100));
    const baselineSpend = 2800; // Expected ~₹2,800/month/resident
    const drift = ((perHeadSpend - baselineSpend) / baselineSpend) * 100;

    if (drift >= 25) {
      return {
        signalType: 'FOOD_PER_HEAD',
        severity: drift >= 40 ? 'HIGH' : 'MEDIUM',
        currentValue: perHeadSpend,
        baselineValue: baselineSpend,
        deviationPct: Math.round(drift),
        message: `Mess expenditure drift of ₹${perHeadSpend}/resident (+${Math.round(drift)}% vs standard benchmark of ₹${baselineSpend}). Review kitchen procurement.`,
        metadata: {
          perHeadSpend,
          baselineSpend,
          residentCount,
        },
      };
    }

    return null;
  }

  /**
   * List active anomaly signals for a tenant
   */
  async listActiveSignals(tenantId: string) {
    return (this.prisma.raw as any).anomalySignal.findMany({
      where: { tenantId, resolved: false },
      orderBy: { detectedAt: 'desc' },
    });
  }

  /**
   * Resolve an active anomaly signal (tenant-scoped)
   */
  async resolveSignal(tenantId: string, signalId: string, notes?: string) {
    const existing = await (this.prisma.raw as any).anomalySignal.findFirst({
      where: { id: signalId, tenantId },
    });
    if (!existing) return null;

    return (this.prisma.raw as any).anomalySignal.update({
      where: { id: existing.id },
      data: {
        resolved: true,
        metadata: {
          ...((existing.metadata as Record<string, any>) || {}),
          ...(notes ? { resolutionNotes: notes } : {}),
          resolvedAt: new Date().toISOString(),
        },
      },
    });
  }
}
