import { PrismaClient } from '@prisma/client';
import { TENANT_SCOPED_MODELS } from './tenant-models';

export type TenantScope = {
  tenantId?: string;
  bypassTenantScope?: boolean;
};

export type TenantScopeProvider = () => TenantScope | undefined;

/**
 * Merge tenantId into where. Prefer a flat `{ ...where, tenantId }` over `AND: [...]`
 * so Prisma `WhereUniqueInput` ops (update/delete/findUnique/upsert) still accept `id`.
 * Server tenantId always wins over any client-supplied value.
 */
function injectWhere(args: Record<string, unknown>, tenantId: string): void {
  const where = (args.where as Record<string, unknown> | undefined) ?? {};
  args.where = { ...where, tenantId };
}

function injectCreateData(data: unknown, tenantId: string): unknown {
  if (Array.isArray(data)) {
    return data.map((row) => ({ ...(row as object), tenantId }));
  }
  if (data && typeof data === 'object') {
    return { ...(data as object), tenantId };
  }
  return data;
}

export function withTenantScope<T extends PrismaClient>(
  client: T,
  getScope: TenantScopeProvider,
) {
  return client.$extends({
    name: 'tenantScope',
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          if (!TENANT_SCOPED_MODELS.has(model)) {
            return query(args);
          }

          const scope = getScope();
          if (scope?.bypassTenantScope) {
            return query(args);
          }

          const tenantId = scope?.tenantId;
          if (!tenantId) {
            throw new Error('TENANT_CONTEXT_MISSING');
          }

          const nextArgs = { ...(args as Record<string, unknown>) };

          if (operation === 'create') {
            nextArgs.data = injectCreateData(nextArgs.data, tenantId);
          } else if (operation === 'createMany' || operation === 'createManyAndReturn') {
            nextArgs.data = injectCreateData(nextArgs.data, tenantId);
          } else if (operation === 'upsert') {
            nextArgs.create = injectCreateData(nextArgs.create, tenantId);
            injectWhere(nextArgs, tenantId);
            if (nextArgs.update && typeof nextArgs.update === 'object') {
              nextArgs.update = { ...(nextArgs.update as object), tenantId };
            }
          } else {
            injectWhere(nextArgs, tenantId);
          }

          return query(nextArgs);
        },
      },
    },
  });
}

export function createBasePrismaClient(): PrismaClient {
  return new PrismaClient();
}

