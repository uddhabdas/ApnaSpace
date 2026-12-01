import { Injectable, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { TenantContext } from './tenant-context';
import { TenantResolverService } from './tenant-resolver.service';

@Injectable()
export class TenantMiddleware implements NestMiddleware {
  constructor(private readonly resolver: TenantResolverService) {}

  use(req: Request, res: Response, next: NextFunction): void {
    const rawHost = (req.headers['x-forwarded-host'] as string) || req.headers.host;
    const headerTenantId = (req.headers['x-tenant-id'] as string) || undefined;
    const cleanHeaderTenantId =
      headerTenantId && headerTenantId !== 'undefined' && headerTenantId !== 'null'
        ? headerTenantId
        : undefined;

    const normalizedHost = this.resolver.normalizeHost(rawHost) ?? undefined;

    void this.resolver
      .resolveTenant({ host: rawHost, tenantId: cleanHeaderTenantId })
      .then((tenant) => {
        req.apnaTenantId = tenant?.id;
        const store = { tenantId: tenant?.id, host: normalizedHost };
        (req as any).tenantContextStore = store;
        TenantContext.run(store, () => next());
      })
      .catch(next);
  }
}
