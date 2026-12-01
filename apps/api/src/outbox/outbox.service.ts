import { Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';

export type CreateOutboxEventInput = {
  eventType: string;
  tenantId: string;
  aggregateId: string;
  aggregateVersion?: number;
  payload: Record<string, any>;
  correlationId?: string | null;
  occurredAt?: Date;
};

@Injectable()
export class OutboxService {
  private readonly logger = new Logger(OutboxService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Insert an event into the transactional outbox table.
   * Can accept a Prisma transaction client (tx) so the event commits atomically
   * with the operational business entity modification.
   */
  async recordEvent(
    txOrPrisma: any,
    input: CreateOutboxEventInput,
  ) {
    const client = txOrPrisma || this.prisma.raw;
    const eventId = randomUUID();
    const now = new Date();

    const created = await client.outboxEvent.create({
      data: {
        eventId,
        eventType: input.eventType,
        eventVersion: 1,
        tenantId: input.tenantId,
        aggregateId: input.aggregateId,
        aggregateVersion: input.aggregateVersion ?? 1,
        occurredAt: input.occurredAt ?? now,
        producedAt: now,
        correlationId: input.correlationId ?? null,
        payload: input.payload,
        status: 'PENDING',
        retryCount: 0,
        deadLetter: false,
      },
    });

    this.logger.debug(
      `Recorded outbox event: ${input.eventType} [${eventId}] for tenant ${input.tenantId}`,
    );
    return created;
  }

  /**
   * Fetch unpublished events waiting for relay processing
   */
  async getPendingEvents(limit = 100) {
    return (this.prisma.raw as any).outboxEvent.findMany({
      where: {
        status: 'PENDING',
        deadLetter: false,
      },
      orderBy: { occurredAt: 'asc' },
      take: limit,
    });
  }

  /**
   * Mark event as published successfully
   */
  async markPublished(eventId: string) {
    return (this.prisma.raw as any).outboxEvent.update({
      where: { eventId },
      data: {
        status: 'PUBLISHED',
        publishedAt: new Date(),
      },
    });
  }

  /**
   * Mark event as failed and route to dead-letter queue after max retries
   */
  async markFailed(eventId: string, errorMessage: string) {
    const existing = await (this.prisma.raw as any).outboxEvent.findUnique({
      where: { eventId },
    });
    if (!existing) return null;

    const newRetryCount = existing.retryCount + 1;
    const isDeadLetter = newRetryCount >= 5;

    return (this.prisma.raw as any).outboxEvent.update({
      where: { eventId },
      data: {
        retryCount: newRetryCount,
        status: isDeadLetter ? 'FAILED' : 'PENDING',
        deadLetter: isDeadLetter,
        error: errorMessage,
      },
    });
  }

  /**
   * Get operational metrics for the outbox table (lag, backlog, dead-letter count)
   */
  async getOutboxMetrics() {
    const [backlogCount, deadLetterCount, oldestPending] = await Promise.all([
      (this.prisma.raw as any).outboxEvent.count({
        where: { status: 'PENDING', deadLetter: false },
      }),
      (this.prisma.raw as any).outboxEvent.count({
        where: { deadLetter: true },
      }),
      (this.prisma.raw as any).outboxEvent.findFirst({
        where: { status: 'PENDING', deadLetter: false },
        orderBy: { occurredAt: 'asc' },
        select: { occurredAt: true },
      }),
    ]);

    const lagSeconds = oldestPending?.occurredAt
      ? Math.max(0, Math.round((Date.now() - new Date(oldestPending.occurredAt).getTime()) / 1000))
      : 0;

    return {
      backlogCount,
      deadLetterCount,
      lagSeconds,
      healthy: backlogCount < 500 && deadLetterCount === 0 && lagSeconds < 300,
    };
  }
}

