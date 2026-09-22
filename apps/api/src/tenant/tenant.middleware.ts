import { Injectable, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { TenantContext } from './tenant-context';
import { TenantResolverService } from './tenant-resolver.service';

@Injectable()
export class TenantMiddleware implements NestMiddleware {
  constructor(private readonly resolver: TenantResolverService) {}

  use(req: Request, res: Response, next: NextFunction): void {
    void this.resolver
      .resolveFromHost(req.headers.host)
      .then((tenant) => {
        req.apnaTenantId = tenant?.id;
        TenantContext.run({ tenantId: tenant?.id }, () => next());
      })
      .catch(next);
  }
}
