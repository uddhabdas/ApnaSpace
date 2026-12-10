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
import { verifyGoogleIdToken } from './google-token';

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
      if (attempts === 1) await this.redis.expire(failKey, 900).catch(() => { });
      throw new UnauthorizedException('Invalid credentials');
    }

    const ok = await argon2.verify(user.passwordHash, input.password);
    if (!ok) {
      const attempts = await this.redis.incr(failKey).catch(() => 1);
      if (attempts === 1) await this.redis.expire(failKey, 900).catch(() => { });
      throw new UnauthorizedException('Invalid credentials');
    }

    // Clear failed attempts upon successful authentication
    await this.redis.del(failKey).catch(() => { });

    const ctx = TenantContext.get();
    const tenantId = ctx?.tenantId;
    const requestHost = ctx?.host;
    if (user.isPlatformSuperAdmin) {
      const tokens = await this.issueTokens({ userId: user.id, tenantId, res });
      await this.audit(user.id, tenantId, 'login');
      return {
        success: true,
        data: {
          user: this.publicUser(user),
          role: RoleCode.PLATFORM_SUPER_ADMIN,
          roles: [RoleCode.PLATFORM_SUPER_ADMIN],
          tenantId: tenantId ?? null,
          ...tokens,
        },
      };
    }

    const memberships = await this.prisma.raw.tenantMembership.findMany({
      where: { userId: user.id },
      include: { tenant: true },
    });

    const isLocalHost =
      !requestHost ||
      requestHost === 'localhost' ||
      requestHost === '127.0.0.1' ||
      requestHost === '::1';

    if (!tenantId && !isLocalHost) {
      throw new UnauthorizedException('Unknown tenant host');
    }

    const staffMemberships = memberships.filter((m) => m.role !== RoleCode.RESIDENT);
    if (!staffMemberships.length) {
      const residentMembership = tenantId
        ? memberships.find((m) => m.role === RoleCode.RESIDENT && m.tenantId === tenantId)
        : memberships.find((m) => m.role === RoleCode.RESIDENT);
      if (residentMembership) {
        const activeTenantId = residentMembership.tenantId;
        const tokens = await this.issueTokens({ userId: user.id, tenantId: activeTenantId, res });
        await this.audit(user.id, activeTenantId, 'login');
        return {
          success: true,
          data: {
            user: this.publicUser(user),
            role: RoleCode.RESIDENT,
            roles: [RoleCode.RESIDENT],
            tenantId: activeTenantId,
            ...tokens,
          },
        };
      }
      throw new ForbiddenException(
        'No active membership found for this account.',
      );
    }

    const activeMembership = tenantId
      ? staffMemberships.find((m) => m.tenantId === tenantId)
      : staffMemberships[0];
    if (!activeMembership) {
      throw new ForbiddenException('You do not have access to this tenant');
    }

    const authorizedRoles = Array.from(new Set(staffMemberships.map((m) => m.role)));
    const activeTenantId = activeMembership.tenantId;

    const tokens = await this.issueTokens({ userId: user.id, tenantId: activeTenantId, res });
    await this.audit(user.id, activeTenantId, 'login');
    return {
      success: true,
      data: {
        user: this.publicUser(user),
        role: activeMembership.role,
        roles: authorizedRoles,
        tenantId: activeTenantId,
        ...tokens,
      },
    };
  }

  async sendResidentOtp(mobile: string, ip: string): Promise<{ success: true; data: { sent: true } }> {
    const cleanMobile = mobile.trim();
    const normalized = cleanMobile.startsWith('+') ? cleanMobile : `+91${cleanMobile}`;
    let tenantId = TenantContext.get()?.tenantId;

    if (!tenantId) {
      const resident = await this.prisma.raw.resident.findFirst({
        where: { OR: [{ mobile: cleanMobile }, { mobile: normalized }] },
      });
      if (!resident) {
        throw new UnauthorizedException('No resident invitation found for this mobile number');
      }
      tenantId = resident.tenantId;
    } else {
      const resident = await this.prisma.raw.resident.findFirst({
        where: { tenantId, OR: [{ mobile: cleanMobile }, { mobile: normalized }] },
      });
      if (!resident) {
        throw new UnauthorizedException('Invitation not found for this mobile');
      }
    }

    await this.otp.issue({ tenantId, mobile: normalized, ip });
    return { success: true, data: { sent: true } };
  }

  async verifyResidentOtp(input: VerifyOtpInput, res: Response) {
    const cleanMobile = input.mobile.trim();
    const normalized = cleanMobile.startsWith('+') ? cleanMobile : `+91${cleanMobile}`;
    let tenantId = TenantContext.get()?.tenantId;

    const resident = tenantId
      ? await this.prisma.raw.resident.findFirst({
        where: { tenantId, OR: [{ mobile: cleanMobile }, { mobile: normalized }] },
      })
      : await this.prisma.raw.resident.findFirst({
        where: { OR: [{ mobile: cleanMobile }, { mobile: normalized }] },
      });

    if (!resident) {
      throw new UnauthorizedException('Resident not found for this mobile');
    }
    tenantId = resident.tenantId;

    await this.otp.verify({ tenantId, mobile: normalized, code: input.code });

    const user = resident.userId
      ? await this.prisma.raw.user.findUniqueOrThrow({ where: { id: resident.userId } })
      : await this.prisma.raw.user.upsert({
        where: { mobile: normalized },
        create: { mobile: normalized, status: UserStatus.ACTIVE },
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

    return this.finishResidentLogin(user, tenantId, res, 'login');
  }

  async getResidentGoogleConfig() {
    const clientId = getEnv().GOOGLE_OAUTH_CLIENT_ID?.trim() ?? '';
    return {
      success: true,
      data: {
        enabled: clientId.length > 0,
        clientId: clientId || null,
      },
    };
  }

  async verifyResidentGoogle(idToken: string, res: Response) {
    const clientId = getEnv().GOOGLE_OAUTH_CLIENT_ID?.trim() ?? '';
    const { sub, email } = await verifyGoogleIdToken(idToken, clientId);
    const resident = await this.findResidentForGoogleEmail(email);
    if (!resident) {
      throw new ForbiddenException(
        'No resident record found for this Google account. Ask your PG to invite you using the same email.',
      );
    }

    const tenantId = resident.tenantId;
    const syntheticMobile = `google:${sub}`;
    let user =
      (await this.prisma.raw.user.findFirst({
        where: {
          OR: [{ googleSub: sub }, { email }, { mobile: syntheticMobile }],
        },
      })) ?? null;

    if (!user) {
      user = await this.prisma.raw.user.create({
        data: {
          mobile: syntheticMobile,
          email,
          googleSub: sub,
          status: UserStatus.ACTIVE,
        },
      });
    } else {
      user = await this.prisma.raw.user.update({
        where: { id: user.id },
        data: {
          googleSub: sub,
          email: user.email ?? email,
        },
      });
    }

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

    return this.finishResidentLogin(user, tenantId, res, 'login_google');
  }

  private async findResidentForGoogleEmail(email: string) {
    const normalized = email.trim().toLowerCase();
    const tenantId = TenantContext.get()?.tenantId;

    const profile = await this.prisma.raw.residentProfile.findFirst({
      where: { email: { equals: normalized, mode: 'insensitive' } },
      include: { resident: true },
    });
    if (profile?.resident) {
      if (!tenantId || profile.resident.tenantId === tenantId) {
        return profile.resident;
      }
    }

    const user = await this.prisma.raw.user.findFirst({
      where: { email: normalized },
    });
    if (!user) {
      return null;
    }

    const memberships = await this.prisma.raw.tenantMembership.findMany({
      where: { userId: user.id, role: RoleCode.RESIDENT },
    });
    const membership = tenantId
      ? memberships.find((m) => m.tenantId === tenantId)
      : memberships[0];
    if (!membership) {
      return null;
    }

    return this.prisma.raw.resident.findFirst({
      where: {
        tenantId: membership.tenantId,
        OR: [{ userId: user.id }, { mobile: user.mobile }],
      },
    });
  }

  private async finishResidentLogin(
    user: { id: string; mobile: string; email: string | null; isPlatformSuperAdmin: boolean },
    tenantId: string,
    res: Response,
    auditAction: string,
  ) {
    const tokens = await this.issueTokens({ userId: user.id, tenantId, res });
    await this.audit(user.id, tenantId, auditAction);
    return {
      success: true,
      data: {
        user: this.publicUser(user),
        role: RoleCode.RESIDENT,
        roles: [RoleCode.RESIDENT],
        tenantId,
        ...tokens,
      },
    };
  }

  async forgotPassword(identifier: string) {
    const cleanId = identifier.trim().toLowerCase();
    const user = await this.prisma.raw.user.findFirst({
      where: {
        OR: [{ email: cleanId }, { mobile: identifier.trim() }],
      },
    });

    if (user && user.passwordHash) {
      const resetToken = randomBytes(32).toString('hex');
      const key = `auth:pwd_reset:${resetToken}`;
      await this.redis.setex(key, 3600, user.id).catch(() => { });
    }

    return {
      success: true,
      data: {
        message:
          'If an account is associated with this identifier, password reset instructions have been sent.',
      },
    };
  }

  async resetPassword(token: string, newPassword: string) {
    const key = `auth:pwd_reset:${token}`;
    const userId = await this.redis.get(key).catch(() => null);
    if (!userId) {
      throw new HttpException('Invalid or expired password reset link', HttpStatus.BAD_REQUEST);
    }
    const user = await this.prisma.raw.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new HttpException('User not found', HttpStatus.BAD_REQUEST);
    }
    const newHash = await argon2.hash(newPassword, SECURE_ARGON2_OPTIONS);
    await this.prisma.raw.user.update({
      where: { id: user.id },
      data: { passwordHash: newHash },
    });
    await this.prisma.raw.refreshToken.updateMany({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    await this.redis.del(key).catch(() => { });
    await this.audit(user.id, undefined, 'password_reset');
    return {
      success: true,
      data: {
        message: 'Password has been successfully reset. Please sign in with your new password.',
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

  async authenticateAccessToken(token: string, hostTenantId?: string, headerTenantId?: string) {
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

      // Priority 1: Host-resolved tenant
      // Priority 2: Explicit X-Tenant-Id header
      // Priority 3: JWT payload tenantId
      const cleanHeaderTenantId =
        headerTenantId && headerTenantId !== 'undefined' && headerTenantId !== 'null'
          ? headerTenantId
          : undefined;
      const cleanPayloadTenantId =
        payload.tenantId && payload.tenantId !== 'undefined' && payload.tenantId !== 'null'
          ? payload.tenantId
          : undefined;

      const candidateTenantId: string | undefined =
        hostTenantId ?? cleanHeaderTenantId ?? cleanPayloadTenantId ?? undefined;

      let resolvedTenantId: string | undefined = candidateTenantId;
      let role: RoleCode | undefined = user.isPlatformSuperAdmin
        ? RoleCode.PLATFORM_SUPER_ADMIN
        : undefined;

      if (user.isPlatformSuperAdmin) {
        // Platform super admins can manage any tenant.
        if (resolvedTenantId) {
          const tenantExists = await this.prisma.raw.tenant.findUnique({
            where: { id: resolvedTenantId },
          });
          if (!tenantExists) {
            resolvedTenantId = undefined;
          }
        }
        // If still unresolved (e.g. browsing /owner screens on localhost without host/header),
        // fallback to the first active tenant in the system so tenant-scoped mutations do not crash.
        if (!resolvedTenantId) {
          const firstTenant = await this.prisma.raw.tenant.findFirst({
            where: { status: 'ACTIVE' },
            orderBy: { createdAt: 'asc' },
          });
          resolvedTenantId = firstTenant?.id;
        }
      } else {
        // Non-superadmin: fetch memberships
        const userMemberships = await this.prisma.raw.tenantMembership.findMany({
          where: { userId: user.id },
          orderBy: { createdAt: 'asc' },
        });

        if (hostTenantId) {
          // If a verified host domain was specified (e.g. demo-b.localhost), user MUST belong to it
          const membership = userMemberships.find((m) => m.tenantId === hostTenantId);
          if (!membership) {
            throw new ForbiddenException('User is not a member of this tenant');
          }
          resolvedTenantId = hostTenantId;
          role = membership.role;
        } else if (candidateTenantId) {
          // Candidate tenant from header or JWT payload
          const membership = userMemberships.find((m) => m.tenantId === candidateTenantId);
          if (membership) {
            resolvedTenantId = membership.tenantId;
            role = membership.role;
          } else if (userMemberships.length > 0) {
            // If requested tenant doesn't match this user, fallback to primary membership
            resolvedTenantId = userMemberships[0].tenantId;
            role = userMemberships[0].role;
          } else {
            throw new ForbiddenException('User is not a member of any active tenant');
          }
        } else if (userMemberships.length > 0) {
          // No tenant specified anywhere (localhost): default to primary membership
          resolvedTenantId = userMemberships[0].tenantId;
          role = userMemberships[0].role;
        }
      }

      return {
        id: user.id,
        mobile: user.mobile,
        email: user.email,
        isPlatformSuperAdmin: user.isPlatformSuperAdmin,
        role,
        tenantId: resolvedTenantId,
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
