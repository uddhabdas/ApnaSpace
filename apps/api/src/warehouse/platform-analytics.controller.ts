import {
  Controller,
  Get,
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
      dimRoomsCount,
      dimBedsCount,
      dqResults,
    ] = await Promise.all([
      this.outbox.getOutboxMetrics(),
      (this.prisma.raw as any).warehouseRawEvent.count(),
      (this.prisma.raw as any).warehouseStagingEvent.count(),
      (this.prisma.raw as any).factInvoiceIssued.count(),
      (this.prisma.raw as any).factPayment.count(),
      (this.prisma.raw as any).factOccupancyDaily.count(),
      (this.prisma.raw as any).dimRoom.count(),
      (this.prisma.raw as any).dimBed.count(),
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
          dimRooms: dimRoomsCount,
          dimBeds: dimBedsCount,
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
   */
  @Post('pipeline/run')
  async runPipelineSweep() {
    const ingestRes = await this.ingest.ingestFromOutbox(500);
    await this.ingest.syncDimensions();
    await this.ingest.snapshotDailyOccupancy(new Date());
    const anomalyRes = await this.anomalies.detectAnomalies();
    const dqRes = await this.dq.runAllChecks();

    return {
      success: true,
      data: {
        ingestedCount: ingestRes.ingestedCount,
        processedCount: ingestRes.processedCount,
        signalsGenerated: anomalyRes.signalsGenerated,
        dqPassRate: dqRes.dqPassRate,
        dqPassed: dqRes.passed,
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
}

