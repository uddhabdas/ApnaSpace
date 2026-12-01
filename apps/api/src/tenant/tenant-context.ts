import { AsyncLocalStorage } from 'node:async_hooks';
import type { RoleCode } from '@prisma/client';

export type TenantContextValue = {
  tenantId?: string;
  host?: string;
  userId?: string;
  role?: RoleCode;
  bypassTenantScope?: boolean;
};

const storage = new AsyncLocalStorage<TenantContextValue>();

export const TenantContext = {
  run<T>(value: TenantContextValue, fn: () => T): T {
    return storage.run(value, fn);
  },
  enter(value: TenantContextValue): void {
    const current = storage.getStore();
    if (current) {
      Object.assign(current, value);
    } else {
      storage.enterWith(value);
    }
  },
  get(): TenantContextValue | undefined {
    return storage.getStore();
  },
  requireTenantId(): string {
    const current = storage.getStore();
    if (!current?.tenantId) {
      throw new Error('TENANT_CONTEXT_MISSING');
    }
    return current.tenantId;
  },
};
