import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import type { Request } from 'express';
import { Observable } from 'rxjs';
import { TenantContext } from './tenant-context';

@Injectable()
export class TenantInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<Request>();
    const previous = TenantContext.get();
    TenantContext.enter({
      tenantId: req.user?.tenantId ?? req.apnaTenantId ?? previous?.tenantId,
      userId: req.user?.id ?? previous?.userId,
      role: req.user?.role ?? previous?.role,
      bypassTenantScope: previous?.bypassTenantScope,
    });
    return next.handle();
  }
}
