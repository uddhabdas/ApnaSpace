import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { createRedis } from '../common/redis';

@Injectable()
export class HealthService {
  constructor(private readonly prisma: PrismaService) {}

  async check(): Promise<{ postgres: boolean; redis: boolean }> {
    let postgres = false;
    let redis = false;
    try {
      await this.prisma.raw.$queryRaw`SELECT 1`;
      postgres = true;
    } catch {
      postgres = false;
    }
    const client = createRedis({ maxRetriesPerRequest: 1, lazyConnect: true });
    try {
      await client.connect().catch(() => {});
      const pong = await client.ping();
      redis = pong === 'PONG';
    } catch {
      redis = false;
    } finally {
      await client.quit().catch(() => client.disconnect());
    }
    return { postgres, redis };
  }
}
