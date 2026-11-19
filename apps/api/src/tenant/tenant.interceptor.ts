import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import type { Request } from 'express';
import { Observable } from 'rxjs';
import { TenantContext } from './tenant-context';

@Injectable()
export class TenantInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<Request>();
    const previous = TenantContext.get();
    const headerTenantId = (req.headers['x-tenant-id'] as string) || undefined;
    const cleanHeaderTenantId =
      headerTenantId && headerTenantId !== 'undefined' && headerTenantId !== 'null'
        ? headerTenantId
        : undefined;

    const tenantId =
      req.user?.tenantId ??
      req.apnaTenantId ??
      cleanHeaderTenantId ??
      previous?.tenantId;
    const userId = req.user?.id ?? previous?.userId;
    const role = req.user?.role ?? previous?.role;
    const bypassTenantScope =
      req.user?.isPlatformSuperAdmin && !tenantId ? true : previous?.bypassTenantScope ?? false;

    TenantContext.enter({
      tenantId,
      userId,
      role,
      bypassTenantScope,
    });

    return next.handle();
  }
}
