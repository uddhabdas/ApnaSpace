import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { OutboxModule } from '../outbox/outbox.module';
import { WarehouseIngestService } from './warehouse-ingest.service';
import { DataQualityService } from './data-quality.service';
import { AnomalyDetectionService } from './anomaly-detection.service';
import { OwnerAnalyticsController } from './owner-analytics.controller';
import { PlatformAnalyticsController } from './platform-analytics.controller';

@Module({
  imports: [PrismaModule, OutboxModule],
  controllers: [OwnerAnalyticsController, PlatformAnalyticsController],
  providers: [
    WarehouseIngestService,
    DataQualityService,
    AnomalyDetectionService,
  ],
  exports: [
    WarehouseIngestService,
    DataQualityService,
    AnomalyDetectionService,
  ],
})
export class WarehouseModule {}

