import { Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { createRedis } from '../common/redis';

@Injectable()
export class HealthService {
  constructor(private readonly prisma: PrismaService) {}

  async check(): Promise<{
    postgres: boolean;
    redis: boolean;
    bullmq?: { notificationsWaiting: number; notificationsActive: number };
  }> {
    let postgres = false;
    let redis = false;
    try {
      await this.prisma.raw.$queryRaw`SELECT 1`;
      postgres = true;
    } catch {
      postgres = false;
    }
    const client = createRedis({ maxRetriesPerRequest: 1, lazyConnect: true });
    let bullmq: { notificationsWaiting: number; notificationsActive: number } | undefined;
    try {
      await client.connect().catch(() => {});
      const pong = await client.ping();
      redis = pong === 'PONG';
      if (redis) {
        try {
          const queue = new Queue('notifications', { connection: client as never });
          const counts = await queue.getJobCounts('waiting', 'active');
          bullmq = {
            notificationsWaiting: counts.waiting ?? 0,
            notificationsActive: counts.active ?? 0,
          };
          await queue.close();
        } catch {
          bullmq = undefined;
        }
      }
    } catch {
      redis = false;
    } finally {
      await client.quit().catch(() => client.disconnect());
    }

    return { postgres, redis, bullmq };
  }
}
