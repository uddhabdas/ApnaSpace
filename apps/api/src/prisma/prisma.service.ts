import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { createBasePrismaClient, withTenantScope } from '@apnaspace/database';
import { TenantContext } from '../tenant/tenant-context';

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  readonly raw = createBasePrismaClient();
  readonly db = withTenantScope(this.raw, () => TenantContext.get());

  async onModuleInit(): Promise<void> {
    await this.raw.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.raw.$disconnect();
  }
}
