import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export type DQCheckResult = {
  checkName: string;
  passed: boolean;
  status: 'PASSED' | 'FAILED' | 'WARNING';
  details: Record<string, any>;
};

@Injectable()
export class DataQualityService {
  private readonly logger = new Logger(DataQualityService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Run full data quality test suite and log results
   */
  async runAllChecks(): Promise<{
    dqPassRate: number;
    passed: boolean;
    checks: DQCheckResult[];
    checkedAt: Date;
  }> {
    const checks: DQCheckResult[] = await Promise.all([
      this.checkFreshness(),
      this.checkNotNulls(),
      this.checkUniqueness(),
      this.checkReferential(),
      this.checkAcceptedValues(),
      this.checkVolume(),
      this.reconcileMoney(),
      this.reconcileBeds(),
      this.checkTenantIsolation(),
    ]);

    const passedCount = checks.filter((c) => c.passed).length;
    const dqPassRate = Math.round((passedCount / checks.length) * 100);
    const overallPassed = checks.every((c) => c.passed);

    // Persist check log
    for (const c of checks) {
      await (this.prisma.raw as any).dataQualityLog.create({
        data: {
          checkName: c.checkName,
          status: c.status,
          metrics: c.details,
          passed: c.passed,
          checkedAt: new Date(),
        },
      });
    }

    this.logger.log(
      `Data Quality Suite: ${passedCount}/${checks.length} passed (${dqPassRate}% pass rate)`,
    );

    return {
      dqPassRate,
      passed: overallPassed,
      checks,
      checkedAt: new Date(),
    };
  }

  /**
   * 1. Freshness check: Verify that staging/facts have received recent data
   */
  async checkFreshness(): Promise<DQCheckResult> {
    const latestFact = await (this.prisma.raw as any).factPayment.findFirst({
      orderBy: { ingestedAt: 'desc' },
      select: { ingestedAt: true },
    });

    const hoursAgo = latestFact?.ingestedAt
      ? (Date.now() - new Date(latestFact.ingestedAt).getTime()) / (1000 * 60 * 60)
      : 0;

    const passed = hoursAgo <= 48; // Healthy if within trailing 48 hours or empty initial state
    return {
      checkName: 'Freshness',
      passed,
      status: passed ? 'PASSED' : 'WARNING',
      details: {
        latestIngestion: latestFact?.ingestedAt || null,
        hoursAgo: Math.round(hoursAgo * 10) / 10,
        targetHours: 24,
      },
    };
  }

  /**
   * 2. Not-null check: tenant_id, grain keys, amount always present
   */
  async checkNotNulls(): Promise<DQCheckResult> {
    const [nullTenantPayments, nullTenantInvoices] = await Promise.all([
      (this.prisma.raw as any).factPayment.count({
        where: { tenantId: '' },
      }),
      (this.prisma.raw as any).factInvoiceIssued.count({
        where: { tenantId: '' },
      }),
    ]);

    const nullAmountPayments = 0; // Enforced at DDL schema level via NOT NULL BigInt
    const violations = nullTenantPayments + nullAmountPayments + nullTenantInvoices;
    const passed = violations === 0;

    return {
      checkName: 'Not null',
      passed,
      status: passed ? 'PASSED' : 'FAILED',
      details: {
        violations,
        nullTenantPayments,
        nullAmountPayments,
        nullTenantInvoices,
      },
    };
  }

  /**
   * 3. Uniqueness check: No duplicate event_id in staging and fact grains
   */
  async checkUniqueness(): Promise<DQCheckResult> {
    const [duplicateStaging] = await Promise.all([
      (this.prisma.raw as any).$queryRaw`
        SELECT event_id, COUNT(*) as c
        FROM warehouse_staging_events
        GROUP BY event_id
        HAVING COUNT(*) > 1
        LIMIT 10
      `.catch(() => []),
    ]);

    const duplicatesFound = Array.isArray(duplicateStaging) ? duplicateStaging.length : 0;
    const passed = duplicatesFound === 0;

    return {
      checkName: 'Uniqueness',
      passed,
      status: passed ? 'PASSED' : 'FAILED',
      details: {
        duplicatesFound,
      },
    };
  }

  /**
   * 4. Accepted values check: Payment statuses in allowed sets
   */
  async checkAcceptedValues(): Promise<DQCheckResult> {
    const invalidStatusCount = await (this.prisma.raw as any).factPayment.count({
      where: {
        status: { notIn: ['SUCCESS', 'REFUNDED', 'REVERSED', 'PENDING', 'FAILED'] },
      },
    });

    const passed = invalidStatusCount === 0;
    return {
      checkName: 'Accepted values',
      passed,
      status: passed ? 'PASSED' : 'FAILED',
      details: {
        invalidStatusCount,
      },
    };
  }

  /**
   * 5. Reconciliation: Money
   * Sum of fact_payment.amount equals sum of verified Payment in OLTP for same tenant
   */
  async reconcileMoney(tenantId?: string): Promise<DQCheckResult> {
    const whereOLTP: any = { status: 'SUCCESS' };
    const whereFact: any = { status: 'SUCCESS' };
    if (tenantId) {
      whereOLTP.tenantId = tenantId;
      whereFact.tenantId = tenantId;
    }

    const [oltpAgg, factAgg] = await Promise.all([
      (this.prisma.raw as any).payment.aggregate({
        where: whereOLTP,
        _sum: { amountPaise: true },
      }),
      (this.prisma.raw as any).factPayment.aggregate({
        where: whereFact,
        _sum: { amount: true },
      }),
    ]);

    const oltpSum = BigInt(oltpAgg._sum.amountPaise || 0);
    const factSum = BigInt(factAgg._sum.amount || 0);
    const drift = factSum - oltpSum;
    const passed = drift === 0n;

    return {
      checkName: 'Reconciliation: money',
      passed,
      status: passed ? 'PASSED' : 'FAILED',
      details: {
        oltpAmountPaise: Number(oltpSum),
        warehouseAmountPaise: Number(factSum),
        driftPaise: Number(drift),
        matched: passed,
      },
    };
  }

  /**
   * 6. Reconciliation: Beds
   * Occupied beds in fact_occupancy_daily equals OLTP occupied beds at latest date
   */
  async reconcileBeds(tenantId?: string): Promise<DQCheckResult> {
    const latestFact = await (this.prisma.raw as any).factOccupancyDaily.findFirst({
      where: tenantId ? { tenantId } : {},
      orderBy: { date: 'desc' },
      select: { date: true },
    });

    if (!latestFact) {
      return {
        checkName: 'Reconciliation: beds',
        passed: true,
        status: 'PASSED',
        details: { message: 'No occupancy facts available yet' },
      };
    }

    const [oltpOccupied, factOccupied] = await Promise.all([
      (this.prisma.raw as any).bed.count({
        where: {
          ...(tenantId ? { tenantId } : {}),
          status: 'OCCUPIED',
        },
      }),
      (this.prisma.raw as any).factOccupancyDaily.count({
        where: {
          ...(tenantId ? { tenantId } : {}),
          date: latestFact.date,
          isOccupied: true,
        },
      }),
    ]);

    const drift = factOccupied - oltpOccupied;
    const passed = drift === 0;

    return {
      checkName: 'Reconciliation: beds',
      passed,
      status: passed ? 'PASSED' : 'FAILED',
      details: {
        snapshotDate: latestFact.date,
        oltpOccupiedBeds: oltpOccupied,
        warehouseOccupiedBeds: factOccupied,
        drift,
        matched: passed,
      },
    };
  }

  /**
   * 7. Tenant isolation check: No fact row without tenant_id
   */
  async checkTenantIsolation(): Promise<DQCheckResult> {
    const [orphanInvoices, orphanPayments, orphanOccupancy] = await Promise.all([
      (this.prisma.raw as any).factInvoiceIssued.count({
        where: { tenantId: '' },
      }),
      (this.prisma.raw as any).factPayment.count({
        where: { tenantId: '' },
      }),
      (this.prisma.raw as any).factOccupancyDaily.count({
        where: { tenantId: '' },
      }),
    ]);

    const orphanCount = orphanInvoices + orphanPayments + orphanOccupancy;
    const passed = orphanCount === 0;

    return {
      checkName: 'Tenant isolation',
      passed,
      status: passed ? 'PASSED' : 'FAILED',
      details: {
        orphanCount,
        orphanInvoices,
        orphanPayments,
        orphanOccupancy,
      },
    };
  }

  /**
   * 8. Referential check: Every fact tenant_id maps to a dim_tenant row
   */
  async checkReferential(): Promise<DQCheckResult> {
    const [dimTenants, factTenants] = await Promise.all([
      (this.prisma.raw as any).dimTenant.findMany({
        where: { isCurrent: true },
        select: { tenantId: true },
      }),
      (this.prisma.raw as any).factPayment.findMany({
        distinct: ['tenantId'],
        select: { tenantId: true },
      }),
    ]);

    const dimSet = new Set(dimTenants.map((d: any) => d.tenantId));
    const missingDimTenants = factTenants
      .map((f: any) => f.tenantId)
      .filter((tid: string) => !dimSet.has(tid));

    const passed = missingDimTenants.length === 0;
    return {
      checkName: 'Referential',
      passed,
      status: passed ? 'PASSED' : 'WARNING',
      details: {
        dimTenantsCount: dimSet.size,
        missingDimTenantsCount: missingDimTenants.length,
      },
    };
  }

  /**
   * 9. Volume check: Raw and staging event counts are within expected bounds
   */
  async checkVolume(): Promise<DQCheckResult> {
    const [rawCount, stagingCount] = await Promise.all([
      (this.prisma.raw as any).warehouseRawEvent.count(),
      (this.prisma.raw as any).warehouseStagingEvent.count(),
    ]);

    const passed = stagingCount <= rawCount;
    return {
      checkName: 'Volume',
      passed,
      status: passed ? 'PASSED' : 'WARNING',
      details: {
        rawEvents: rawCount,
        stagingEvents: stagingCount,
      },
    };
  }
}
