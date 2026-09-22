export { PrismaClient, Prisma } from '@prisma/client';
export * from '@prisma/client';
export { createBasePrismaClient, withTenantScope } from './client';
export type { TenantScope, TenantScopeProvider } from './client';
export { TENANT_SCOPED_MODELS } from './tenant-models';
