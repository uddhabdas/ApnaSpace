import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { AuthService } from './auth.service';
import { TenantContext } from '../tenant/tenant-context';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request>();
    const header = req.headers.authorization;
    const bearer = header?.startsWith('Bearer ') ? header.slice(7) : undefined;
    const cookieToken = (req.cookies as { access_token?: string } | undefined)?.access_token;
    const token = bearer ?? cookieToken;
    if (!token) {
      throw new UnauthorizedException('Authentication required');
    }
    const rawHeaderTenantId = (req.headers['x-tenant-id'] as string) || undefined;
    const headerTenantId =
      rawHeaderTenantId && rawHeaderTenantId !== 'undefined' && rawHeaderTenantId !== 'null'
        ? rawHeaderTenantId
        : undefined;

    req.user = await this.auth.authenticateAccessToken(token, req.apnaTenantId, headerTenantId);
    if (req.user.tenantId) {
      req.apnaTenantId = req.user.tenantId;
    }
    const previous = TenantContext.get();
    TenantContext.enter({
      tenantId: req.user.tenantId ?? req.apnaTenantId ?? previous?.tenantId,
      userId: req.user.id ?? previous?.userId,
      role: req.user.role ?? previous?.role,
      bypassTenantScope:
        req.user.isPlatformSuperAdmin && !req.user.tenantId ? true : previous?.bypassTenantScope ?? false,
    });
    return true;
  }
}
