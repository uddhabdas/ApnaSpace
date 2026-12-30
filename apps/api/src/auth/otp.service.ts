import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { HttpException, HttpStatus, Inject, Injectable, Optional, UnauthorizedException } from '@nestjs/common';
import { getEnv } from '@apnaspace/config';
import { createRedis } from '../common/redis';
import {
  SMS_PROVIDER,
  type SmsProvider,
} from '../notifications/provider/notification-provider.interface';
import type Redis from 'ioredis';

@Injectable()
export class OtpService {
  private redis: Redis;

  constructor(
    @Optional() @Inject(SMS_PROVIDER) private readonly smsProvider?: SmsProvider,
  ) {
    this.redis = createRedis({ maxRetriesPerRequest: 3 });
  }

  private key(tenantId: string, mobile: string): string {
    return `otp:resident:${tenantId}:${mobile}`;
  }

  private hmac(code: string): string {
    return createHmac('sha256', getEnv().JWT_SECRET).update(code).digest('hex');
  }

  async issue(params: { tenantId: string; mobile: string; ip: string }): Promise<void> {
    const env = getEnv();
    const throttleKey = `otp:throttle:${params.tenantId}:${params.mobile}:${params.ip}`;
    const throttled = await this.redis.incr(throttleKey);
    if (throttled === 1) {
      await this.redis.expire(throttleKey, 60);
    }
    if (throttled > 5) {
      throw new HttpException('OTP rate limit exceeded', HttpStatus.TOO_MANY_REQUESTS);
    }

    const existing = await this.redis.get(this.key(params.tenantId, params.mobile) + ':cooldown');
    if (existing) {
      throw new HttpException('Please wait before requesting another OTP', HttpStatus.TOO_MANY_REQUESTS);
    }

    const code =
      env.NODE_ENV !== 'production' && env.OTP_DEV_BYPASS ? '123456' : String(randomInt(0, 1_000_000)).padStart(6, '0');
    const payload = JSON.stringify({ hash: this.hmac(code), attempts: 0 });
    await this.redis.setex(this.key(params.tenantId, params.mobile), 300, payload);
    await this.redis.setex(this.key(params.tenantId, params.mobile) + ':cooldown', 30, '1');

    if (this.smsProvider && !(env.NODE_ENV !== 'production' && env.OTP_DEV_BYPASS)) {
      await this.smsProvider
        .send({
          recipient: params.mobile,
          body: `Your ApnaSpace login OTP is ${code}. Valid for 5 minutes.`,
          type: 'RESIDENT_OTP',
          templateVars: { otp: code },
        })
        .catch(() => { });
    }
  }

  async verify(params: { tenantId: string; mobile: string; code: string }): Promise<void> {
    const env = getEnv();
    const redisKey = this.key(params.tenantId, params.mobile);
    const raw = await this.redis.get(redisKey);
    if (!raw) {
      if (env.NODE_ENV !== 'production' && env.OTP_DEV_BYPASS && params.code === '123456') {
        return;
      }
      throw new UnauthorizedException('OTP expired or not found');
    }
    const parsed = JSON.parse(raw) as { hash: string; attempts: number };
    if (parsed.attempts >= 5) {
      await this.redis.del(redisKey);
      throw new UnauthorizedException('Too many invalid OTP attempts');
    }
    const expected = Buffer.from(parsed.hash);
    const provided = Buffer.from(this.hmac(params.code));
    const match =
      expected.length === provided.length && timingSafeEqual(expected, provided);
    if (!match) {
      parsed.attempts += 1;
      const ttl = await this.redis.ttl(redisKey);
      await this.redis.setex(redisKey, ttl > 0 ? ttl : 60, JSON.stringify(parsed));
      throw new UnauthorizedException('Invalid OTP');
    }
    await this.redis.del(redisKey);
  }

  async close(): Promise<void> {
    await this.redis.quit();
  }
}
