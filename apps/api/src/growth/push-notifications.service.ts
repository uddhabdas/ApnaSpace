import { Injectable } from '@nestjs/common';
import type { PushSubscribeInput } from '@apnaspace/validation';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PushNotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  getVapidPublicKey(): string | null {
    const key = process.env.VAPID_PUBLIC_KEY?.trim();
    return key || null;
  }

  async subscribe(userId: string, input: PushSubscribeInput) {
    await this.prisma.raw.pushSubscription.upsert({
      where: { endpoint: input.endpoint },
      create: {
        userId,
        endpoint: input.endpoint,
        p256dh: input.keys.p256dh,
        auth: input.keys.auth,
      },
      update: {
        userId,
        p256dh: input.keys.p256dh,
        auth: input.keys.auth,
      },
    });
    return { success: true, data: { subscribed: true } };
  }

  async unsubscribe(userId: string, endpoint: string) {
    await this.prisma.raw.pushSubscription.deleteMany({ where: { userId, endpoint } });
    return { success: true, data: { subscribed: false } };
  }
}