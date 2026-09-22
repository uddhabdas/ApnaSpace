import { randomBytes, createHash } from 'node:crypto';
import {
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import type { Response } from 'express';
import type Redis from 'ioredis';
import { getEnv } from '@apnaspace/config';
import type { LoginInput, VerifyOtpInput } from '@apnaspace/validation';
import { RoleCode, UserStatus } from '@prisma/client';
import { createRedis } from '../common/redis';
import { PrismaService } from '../prisma/prisma.service';
import { TenantContext } from '../tenant/tenant-context';
import { OtpService } from './otp.service';

export const SECURE_ARGON2_OPTIONS: argon2.Options = {
  type: argon2.argon2id,
  memoryCost: 65536,
  timeCost: 3,
  parallelism: 1,
};

export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, SECURE_ARGON2_OPTIONS);
}

@Injectable()
export class AuthService {
  private redis: Redis;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly otp: OtpService,
  ) {
    this.redis = createRedis({ maxRetriesPerRequest: 1 });
  }

  private cookieOptions() {
    const env = getEnv();
    return {
      httpOnly: true,
      secure: env.NODE_ENV === 'production',
      sameSite: 'lax' as const,
      path: '/',
    };
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private async issueTokens(params: {
    userId: string;
    tenantId?: string;
    res: Response;
  }) {
    const env = getEnv();
    const accessToken = await this.jwt.signAsync(
      { sub: params.userId, tenantId: params.tenantId ?? null, typ: 'access' },
      { secret: env.JWT_SECRET, expiresIn: '15m' },
    );
    const refreshRaw = randomBytes(48).toString('hex');
    const ttlMs = 30 * 24 * 60 * 60 * 1000;
    await this.prisma.raw.refreshToken.create({
      data: {
        userId: params.userId,
        tenantId: params.tenantId,
        tokenHash: this.hashToken(refreshRaw),
        expiresAt: new Date(Date.now() + ttlMs),
      },
    });
    params.res.cookie('access_token', accessToken, {
      ...this.cookieOptions(),
      maxAge: 15 * 60 * 1000,
    });
    params.res.cookie('refresh_token', refreshRaw, {
      ...this.cookieOptions(),
      maxAge: ttlMs,
    });
    return { accessToken, refreshToken: refreshRaw };
  }

  async login(input: LoginInput, res: Response) {
    const identifier = input.identifier.trim().toLowerCase();
    const failKey = `auth:failed_login:${identifier}`;

    const failedCount = await this.redis.get(failKey).catch(() => null);
    if (failedCount && Number(failedCount) >= 5) {
      throw new HttpException(
        'Too many failed login attempts. Account temporarily locked for 15 minutes.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const user = await this.prisma.raw.user.findFirst({
      where: {
        OR: [{ email: identifier }, { mobile: input.identifier.trim() }],
      },
    });

    if (!user?.passwordHash || user.status !== UserStatus.ACTIVE) {
      const attempts = await this.redis.incr(failKey).catch(() => 1);
      if (attempts === 1) await this.redis.expire(failKey, 900).catch(() => {});
      throw new UnauthorizedException('Invalid credentials');
    }

    const ok = await argon2.verify(user.passwordHash, input.password);
    if (!ok) {
      const attempts = await this.redis.incr(failKey).catch(() => 1);
      if (attempts === 1) await this.redis.expire(failKey, 900).catch(() => {});
      throw new UnauthorizedException('Invalid credentials');
    }

    // Clear failed attempts upon successful authentication
    await this.redis.del(failKey).catch(() => {});

    const tenantId = TenantContext.get()?.tenantId;
    if (user.isPlatformSuperAdmin) {
      const tokens = await this.issueTokens({ userId: user.id, tenantId, res });
      await this.audit(user.id, tenantId, 'login');
      return {
        success: true,
        data: {
          user: this.publicUser(user),
          role: RoleCode.PLATFORM_SUPER_ADMIN,
          tenantId: tenantId ?? null,
          ...tokens,
        },
      };
    }

    if (!tenantId) {
      throw new UnauthorizedException('Tenant could not be resolved from host');
    }
    const membership = await this.prisma.raw.tenantMembership.findUnique({
      where: { tenantId_userId: { tenantId, userId: user.id } },
    });
    if (!membership || membership.role === RoleCode.RESIDENT) {
      throw new ForbiddenException('No staff access for this tenant');
    }

    const tokens = await this.issueTokens({ userId: user.id, tenantId, res });
    await this.audit(user.id, tenantId, 'login');
    return {
      success: true,
      data: {
        user: this.publicUser(user),
        role: membership.role,
        tenantId,
        ...tokens,
      },
    };
  }

  async sendResidentOtp(mobile: string, ip: string): Promise<{ success: true; data: { sent: true } }> {
    const tenantId = TenantContext.get()?.tenantId;
    if (!tenantId) {
      throw new UnauthorizedException('Tenant could not be resolved from host');
    }
    const resident = await this.prisma.raw.resident.findUnique({
      where: { tenantId_mobile: { tenantId, mobile } },
    });
    if (!resident) {
      throw new UnauthorizedException('Invitation not found for this mobile');
    }
    await this.otp.issue({ tenantId, mobile, ip });
    return { success: true, data: { sent: true } };
  }

  async verifyResidentOtp(input: VerifyOtpInput, res: Response) {
    const tenantId = TenantContext.get()?.tenantId;
    if (!tenantId) {
      throw new UnauthorizedException('Tenant could not be resolved from host');
    }
    await this.otp.verify({ tenantId, mobile: input.mobile, code: input.code });

    const resident = await this.prisma.raw.resident.findUnique({
      where: { tenantId_mobile: { tenantId, mobile: input.mobile } },
    });
    if (!resident) {
      throw new UnauthorizedException('Resident not found');
    }

    const user = resident.userId
      ? await this.prisma.raw.user.findUniqueOrThrow({ where: { id: resident.userId } })
      : await this.prisma.raw.user.upsert({
          where: { mobile: input.mobile },
          create: { mobile: input.mobile, status: UserStatus.ACTIVE },
          update: {},
        });

    await this.prisma.raw.resident.update({
      where: { id: resident.id },
      data: {
        userId: user.id,
        lifecycleStatus:
          resident.lifecycleStatus === 'INVITED' ? 'OTP_VERIFIED' : resident.lifecycleStatus,
      },
    });

    await this.prisma.raw.tenantMembership.upsert({
      where: { tenantId_userId: { tenantId, userId: user.id } },
      create: { tenantId, userId: user.id, role: RoleCode.RESIDENT },
      update: {},
    });

    const tokens = await this.issueTokens({ userId: user.id, tenantId, res });
    await this.audit(user.id, tenantId, 'login');
    return {
      success: true,
      data: {
        user: this.publicUser(user),
        role: RoleCode.RESIDENT,
        tenantId,
        ...tokens,
      },
    };
  }

  async refresh(refreshToken: string | undefined, res: Response) {
    if (!refreshToken) {
      throw new UnauthorizedException('Missing refresh token');
    }
    const hash = this.hashToken(refreshToken);
    const stored = await this.prisma.raw.refreshToken.findFirst({
      where: { tokenHash: hash },
    });
    if (!stored) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Refresh token reuse detection (RFC 6819)
    // An attempt to use an already revoked token indicates token compromise/replay attack
    if (stored.revokedAt !== null) {
      // Invalidate all active tokens for this user immediately
      await this.prisma.raw.refreshToken.updateMany({
        where: { userId: stored.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await this.audit(stored.userId, stored.tenantId ?? undefined, 'REFRESH_TOKEN_REUSE_REVOCATION');
      res.clearCookie('access_token', this.cookieOptions());
      res.clearCookie('refresh_token', this.cookieOptions());
      throw new UnauthorizedException('Refresh token reuse detected. All sessions terminated.');
    }

    if (stored.expiresAt <= new Date()) {
      throw new UnauthorizedException('Refresh token expired');
    }

    // Rotate: revoke current token
    await this.prisma.raw.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });

    const tokens = await this.issueTokens({
      userId: stored.userId,
      tenantId: stored.tenantId ?? undefined,
      res,
    });
    return { success: true, data: tokens };
  }

  async logout(refreshToken: string | undefined, res: Response) {
    if (refreshToken) {
      await this.prisma.raw.refreshToken.updateMany({
        where: { tokenHash: this.hashToken(refreshToken) },
        data: { revokedAt: new Date() },
      });
    }
    res.clearCookie('access_token', this.cookieOptions());
    res.clearCookie('refresh_token', this.cookieOptions());
    return { success: true, data: { loggedOut: true } };
  }

  async authenticateAccessToken(token: string, hostTenantId?: string) {
    const env = getEnv();
    try {
      const payload = await this.jwt.verifyAsync<{
        sub: string;
        tenantId?: string | null;
        typ: string;
      }>(token, { secret: env.JWT_SECRET });
      if (payload.typ !== 'access') {
        throw new UnauthorizedException();
      }
      const user = await this.prisma.raw.user.findUnique({ where: { id: payload.sub } });
      if (!user || user.status !== UserStatus.ACTIVE) {
        throw new UnauthorizedException();
      }
      const resolvedHostTenant = hostTenantId ?? TenantContext.get()?.tenantId;
      const tenantId = resolvedHostTenant ?? payload.tenantId ?? undefined;
      let role: RoleCode | undefined = user.isPlatformSuperAdmin
        ? RoleCode.PLATFORM_SUPER_ADMIN
        : undefined;
      if (tenantId && !user.isPlatformSuperAdmin) {
        const membership = await this.prisma.raw.tenantMembership.findUnique({
          where: { tenantId_userId: { tenantId, userId: user.id } },
        });
        if (!membership) {
          throw new ForbiddenException('User is not a member of this tenant');
        }
        role = membership.role;
      }
      return {
        id: user.id,
        mobile: user.mobile,
        email: user.email,
        isPlatformSuperAdmin: user.isPlatformSuperAdmin,
        role,
        tenantId,
      };
    } catch (err) {
      if (err instanceof ForbiddenException) throw err;
      throw new UnauthorizedException('Invalid access token');
    }
  }

  private publicUser(user: { id: string; mobile: string; email: string | null; isPlatformSuperAdmin: boolean }) {
    return {
      id: user.id,
      mobile: user.mobile,
      email: user.email,
      isPlatformSuperAdmin: user.isPlatformSuperAdmin,
    };
  }

  private async audit(userId: string, tenantId: string | undefined, action: string) {
    await this.prisma.raw.auditLog.create({
      data: {
        userId,
        tenantId,
        action,
        entityType: 'session',
        entityId: userId,
      },
    });
  }
}
