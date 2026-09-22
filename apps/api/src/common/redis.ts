import Redis from 'ioredis';
import { getEnv } from '@apnaspace/config';

let mockClient: Redis | undefined;

export function createRedis(extra?: { maxRetriesPerRequest?: number; lazyConnect?: boolean }): Redis {
  if (process.env.REDIS_MOCK === 'true') {
    if (!mockClient) {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const RedisMock = require('ioredis-mock') as new () => Redis;
      mockClient = new RedisMock();
    }
    return mockClient;
  }
  return new Redis(getEnv().REDIS_URL, extra ?? {});
}
