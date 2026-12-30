import {
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { PrismaService } from '../prisma/prisma.service';
import { OutboxService } from '../outbox/outbox.service';
import { DataQualityService } from './data-quality.service';
import { AnomalyDetectionService } from './anomaly-detection.service';
import { WarehouseIngestService } from './warehouse-ingest.service';

@ApiTags('platform-analytics')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('PLATFORM_SUPER_ADMIN')
@Controller('platform/analytics')
export class PlatformAnalyticsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly outbox: OutboxService,
    private readonly dq: DataQualityService,
    private readonly anomalies: AnomalyDetectionService,
    private readonly ingest: WarehouseIngestService,
  ) {}

  /**
   * Super Admin: Complete Data Warehouse, Outbox & Data Quality Telemetry
   */
  @Get('warehouse')
  async getWarehouseTelemetry() {
    const [
      outboxMetrics,
      rawEventsCount,
      stagingEventsCount,
      factInvoicesCount,
      factPaymentsCount,
      factOccupancyCount,
      factMessChargeCount,
      dimRoomsCount,
      dimBedsCount,
      dimUserKycCount,
      dimDateCount,
      dqResults,
    ] = await Promise.all([
      this.outbox.getOutboxMetrics(),
      (this.prisma.raw as any).warehouseRawEvent.count(),
      (this.prisma.raw as any).warehouseStagingEvent.count(),
      (this.prisma.raw as any).factInvoiceIssued.count(),
      (this.prisma.raw as any).factPayment.count(),
      (this.prisma.raw as any).factOccupancyDaily.count(),
      (this.prisma.raw as any).factMessCharge.count(),
      (this.prisma.raw as any).dimRoom.count(),
      (this.prisma.raw as any).dimBed.count(),
      (this.prisma.raw as any).dimUserKyc.count(),
      (this.prisma.raw as any).dimDate.count(),
      this.dq.runAllChecks(),
    ]);

    return {
      success: true,
      data: {
        health: {
          status: dqResults.passed && outboxMetrics.healthy ? 'HEALTHY' : 'DEGRADED',
          dqPassRate: dqResults.dqPassRate,
          outboxLagSeconds: outboxMetrics.lagSeconds,
          outboxBacklog: outboxMetrics.backlogCount,
          deadLetterCount: outboxMetrics.deadLetterCount,
        },
        warehouseVolumes: {
          rawEvents: rawEventsCount,
          stagingEvents: stagingEventsCount,
          factInvoices: factInvoicesCount,
          factPayments: factPaymentsCount,
          factOccupancyDaily: factOccupancyCount,
          factMessCharges: factMessChargeCount,
          dimRooms: dimRoomsCount,
          dimBeds: dimBedsCount,
          dimUserKyc: dimUserKycCount,
          dimDate: dimDateCount,
        },
        dataQualityChecks: dqResults.checks,
        checkedAt: dqResults.checkedAt,
      },
    };
  }

  /**
   * Super Admin: Platform-wide Anomaly Signals across all tenants
   */
  @Get('anomalies')
  async getPlatformAnomalies() {
    const [signals, totalActive] = await Promise.all([
      (this.prisma.raw as any).anomalySignal.findMany({
        where: { resolved: false },
        orderBy: { detectedAt: 'desc' },
        take: 50,
      }),
      (this.prisma.raw as any).anomalySignal.count({
        where: { resolved: false },
      }),
    ]);

    return {
      success: true,
      data: {
        totalActive,
        signals,
      },
    };
  }

  /**
   * Super Admin: Manually trigger Outbox Ingest and Dimensions / Reconciliation Sweep
   * Dependency order (Section 9.1): Dimensions -> Facts/Snapshots -> DQ Gate -> Anomaly Signals
   */
  @Post('pipeline/run')
  async runPipelineSweep() {
    await this.ingest.syncDimensions();
    const ingestRes = await this.ingest.ingestFromOutbox(500);
    await this.ingest.snapshotDailyOccupancy(new Date());
    const dqRes = await this.dq.runAllChecks();

    // Section 10: Quality checks run as part of pipeline and block alert publication on failure
    const anomalyRes = dqRes.passed
      ? await this.anomalies.detectAnomalies()
      : { evaluatedTenants: 0, signalsGenerated: 0, signals: [] };

    return {
      success: true,
      data: {
        ingestedCount: ingestRes.ingestedCount,
        processedCount: ingestRes.processedCount,
        signalsGenerated: anomalyRes.signalsGenerated,
        dqPassRate: dqRes.dqPassRate,
        dqPassed: dqRes.passed,
        publicationHalted: !dqRes.passed,
      },
    };
  }

  /**
   * Super Admin: Trigger one-time historical OLTP backfill into Warehouse Marts
   */
  @Post('pipeline/backfill')
  async backfillWarehouse() {
    const result = await this.ingest.backfillFromOLTP();
    const dqRes = await this.dq.runAllChecks();
    return {
      success: true,
      data: {
        ...result,
        dqPassRate: dqRes.dqPassRate,
      },
    };
  }

  /**
   * Super Admin: Rebuild marts from Raw layer without touching OLTP (Section 9.1)
   */
  @Post('pipeline/replay')
  async replayFromRaw() {
    await this.ingest.syncDimensions();
    const replayRes = await this.ingest.replayFromRaw(1000);
    const dqRes = await this.dq.runAllChecks();
    return {
      success: true,
      data: {
        ...replayRes,
        dqPassRate: dqRes.dqPassRate,
        dqPassed: dqRes.passed,
      },
    };
  }

  /**
   * Super Admin: Trace lineage of a fact/event across Outbox -> Raw -> Staging -> Facts -> AuditLog (Section 12)
   */
  @Get('lineage/:eventId')
  async traceLineage(@Param('eventId') eventId: string) {
    const lineage = await this.ingest.traceLineage(eventId);
    return {
      success: true,
      data: lineage,
    };
  }
}

