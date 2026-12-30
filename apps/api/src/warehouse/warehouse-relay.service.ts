import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { WarehouseIngestService } from './warehouse-ingest.service';

/**
 * Automated Transactional Outbox Relay (PDF Section 7.1 & Section 9).
 * Periodically polls unpublished OutboxEvent rows and relays them through
 * Raw -> Staging -> Marts with deduplication and dead-letter handling.
 */
@Injectable()
export class WarehouseRelayService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(WarehouseRelayService.name);
  private timer: NodeJS.Timeout | null = null;
  private isRunning = false;

  constructor(private readonly ingest: WarehouseIngestService) {}

  onModuleInit() {
    const disabled =
      process.env.NODE_ENV === 'test' ||
      process.env.ENABLE_WAREHOUSE_RELAY === 'false';
    if (disabled) return;

    const intervalMs = Number(process.env.WAREHOUSE_RELAY_INTERVAL_MS || 30000);
    this.timer = setInterval(() => {
      void this.tick();
    }, intervalMs);
    this.logger.log(`Warehouse outbox relay scheduled every ${intervalMs}ms`);
  }

  onModuleDestroy() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  async tick() {
    if (this.isRunning) return;
    this.isRunning = true;
    try {
      const res = await this.ingest.ingestFromOutbox(100);
      if (res.processedCount > 0) {
        this.logger.log(`Relay processed ${res.processedCount} outbox events into warehouse`);
      }
    } catch (err: any) {
      this.logger.warn(`Outbox relay tick skipped: ${err?.message || 'unknown error'}`);
    } finally {
      this.isRunning = false;
    }
  }
}
