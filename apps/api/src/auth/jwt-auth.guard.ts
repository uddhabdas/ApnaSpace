import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { AuthService } from './auth.service';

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
    req.user = await this.auth.authenticateAccessToken(token, req.apnaTenantId);
    return true;
  }
}
