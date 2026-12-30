import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { getEnv } from '@apnaspace/config';
import { KycStatus, ResidentLifecycleStatus } from '@apnaspace/database';
import { KYC_CONSENT_VERSION, type KycStartInput, type KycWebhookInput } from '@apnaspace/validation';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { LifecycleService } from '../residents/lifecycle.service';
import { TenantContext } from '../tenant/tenant-context';
import type { KycProvider } from './kyc-provider';
import { KYC_PROVIDER } from './kyc-provider';

const ACTIVE_ATTEMPT: KycStatus[] = [KycStatus.PENDING, KycStatus.IN_PROGRESS];
const RETRYABLE: KycStatus[] = [KycStatus.FAILED, KycStatus.EXPIRED];

@Injectable()
export class KycService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly lifecycle: LifecycleService,
    private readonly audit: AuditService,
    @Inject(KYC_PROVIDER) private readonly provider: KycProvider,
    @Optional() private readonly notifications?: NotificationsService,
  ) {}

  async isKycRequired(tenantId?: string): Promise<boolean> {
    const id = tenantId ?? TenantContext.requireTenantId();
    const [settings, feature] = await Promise.all([
      this.prisma.raw.tenantSettings.findUnique({ where: { tenantId: id } }),
      this.prisma.raw.tenantFeature.findUnique({
        where: { tenantId_key: { tenantId: id, key: 'kyc_enabled' } },
      }),
    ]);
    const featureOn = feature?.enabled !== false;
    const mandatory = settings?.kycMandatory !== false;
    return featureOn && mandatory;
  }

  async getMe(userId: string) {
    const resident = await this.requireOwnResident(userId);
    const attempts = await this.prisma.db.residentKyc.findMany({
      where: { residentId: resident.id },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    const latest = attempts[0] ?? null;
    const required = await this.isKycRequired();
    return {
      success: true,
      data: {
        required,
        lifecycleStatus: resident.lifecycleStatus,
        latest,
        attempts: attempts.map((a) => ({
          id: a.id,
          provider: a.provider,
          status: a.status,
          verifiedAt: a.verifiedAt,
          failureReason: a.failureReason,
          consentGivenAt: a.consentGivenAt,
          consentVersion: a.consentVersion,
          createdAt: a.createdAt,
          // never expose raw identity material — providerReferenceId ok for support
          providerReferenceId: a.providerReferenceId,
        })),
        notStarted: !latest,
      },
    };
  }

  async getForResident(residentId: string) {
    const resident = await this.prisma.db.resident.findFirst({ where: { id: residentId } });
    if (!resident) throw new NotFoundException('Resident not found');
    const attempts = await this.prisma.db.residentKyc.findMany({
      where: { residentId },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    return {
      success: true,
      data: {
        residentId,
        lifecycleStatus: resident.lifecycleStatus,
        latest: attempts[0] ?? null,
        attempts,
      },
    };
  }

  async start(userId: string, input: KycStartInput, ip?: string) {
    if (!input.accepted) {
      throw new BadRequestException('KYC consent is required');
    }
    const required = await this.isKycRequired();
    if (!required) {
      throw new BadRequestException('KYC is not required for this tenant');
    }

    const resident = await this.requireOwnResident(userId);
    const profile = await this.prisma.db.residentProfile.findUnique({
      where: { residentId: resident.id },
    });
    if (!profile?.fullName?.trim()) {
      throw new BadRequestException('Complete profile before starting KYC');
    }
    const contacts = await this.prisma.db.emergencyContact.count({
      where: { residentId: resident.id },
    });
    if (contacts < 1) {
      throw new BadRequestException('Add an emergency contact before starting KYC');
    }

    if (
      resident.lifecycleStatus !== ResidentLifecycleStatus.PROFILE_PENDING &&
      resident.lifecycleStatus !== ResidentLifecycleStatus.KYC_PENDING
    ) {
      throw new BadRequestException(
        `Cannot start KYC from lifecycle ${resident.lifecycleStatus}`,
      );
    }

    const open = await this.prisma.db.residentKyc.findFirst({
      where: { residentId: resident.id, status: { in: ACTIVE_ATTEMPT } },
      orderBy: { createdAt: 'desc' },
    });
    if (open) {
      return {
        success: true,
        data: open,
        meta: { created: false, message: 'KYC already in progress' },
      };
    }

    const verified = await this.prisma.db.residentKyc.findFirst({
      where: { residentId: resident.id, status: KycStatus.VERIFIED },
    });
    if (verified) {
      throw new ConflictException('Resident KYC is already verified');
    }

    const started = await this.provider.startVerification({
      tenantId: TenantContext.requireTenantId(),
      residentId: resident.id,
      mobile: resident.mobile,
      fullName: profile.fullName,
    });

    const consentVersion = input.consentVersion || KYC_CONSENT_VERSION;
    const attempt = await this.prisma.db.residentKyc.create({
      data: {
        tenantId: TenantContext.requireTenantId(),
        residentId: resident.id,
        provider: this.provider.name,
        providerReferenceId: started.providerReferenceId,
        status: KycStatus.IN_PROGRESS,
        consentGivenAt: new Date(),
        consentVersion,
        consentIp: ip ?? null,
      },
    });

    await this.audit.log({
      action: 'KYC_CONSENT_GIVEN',
      entityType: 'resident_kyc',
      entityId: attempt.id,
      metadata: { consentVersion, residentId: resident.id },
    });
    await this.audit.log({
      action: 'KYC_STARTED',
      entityType: 'resident_kyc',
      entityId: attempt.id,
      metadata: {
        residentId: resident.id,
        provider: this.provider.name,
        providerReferenceId: started.providerReferenceId,
      },
    });

    if (resident.lifecycleStatus === ResidentLifecycleStatus.PROFILE_PENDING) {
      await this.lifecycle.transition({
        residentId: resident.id,
        from: ResidentLifecycleStatus.PROFILE_PENDING,
        to: ResidentLifecycleStatus.KYC_PENDING,
      });
      await this.prisma.db.resident.update({
        where: { id: resident.id },
        data: { lifecycleStatus: ResidentLifecycleStatus.KYC_PENDING },
      });
    }

    if (this.notifications) {
      try {
        await this.notifications.dispatch({
          tenantId: resident.tenantId,
          residentId: resident.id,
          type: 'KYC_STARTED',
          idempotencyKey: `notif:kyc_start:${attempt.id}`,
          variables: {},
        });
      } catch {
        // Non-blocking
      }
    }

    return { success: true, data: attempt, meta: { created: true } };
  }

  async refresh(userId: string) {
    const resident = await this.requireOwnResident(userId);
    const latest = await this.prisma.db.residentKyc.findFirst({
      where: { residentId: resident.id },
      orderBy: { createdAt: 'desc' },
    });
    if (!latest?.providerReferenceId) {
      throw new NotFoundException('No KYC attempt found');
    }
    if (latest.status === KycStatus.VERIFIED) {
      return { success: true, data: latest };
    }

    const remote = await this.provider.getVerificationStatus(latest.providerReferenceId);
    return this.applyProviderStatus(latest.id, resident.id, remote.status, remote.failureReason);
  }

  async retry(userId: string, input: KycStartInput, ip?: string) {
    const resident = await this.requireOwnResident(userId);
    const latest = await this.prisma.db.residentKyc.findFirst({
      where: { residentId: resident.id },
      orderBy: { createdAt: 'desc' },
    });
    if (latest && ACTIVE_ATTEMPT.includes(latest.status)) {
      throw new ConflictException('KYC already in progress');
    }
    if (latest && latest.status === KycStatus.VERIFIED) {
      throw new ConflictException('KYC already verified');
    }
    if (latest && !RETRYABLE.includes(latest.status) && latest.status !== KycStatus.PENDING) {
      // allow retry from FAILED/EXPIRED primarily
    }
    await this.audit.log({
      action: 'KYC_RETRY_STARTED',
      entityType: 'resident',
      entityId: resident.id,
      metadata: { previousKycId: latest?.id },
    });
    // Ensure lifecycle is KYC_PENDING for retry
    if (resident.lifecycleStatus === ResidentLifecycleStatus.PROFILE_PENDING) {
      // start() will move to KYC_PENDING
    } else if (resident.lifecycleStatus !== ResidentLifecycleStatus.KYC_PENDING) {
      throw new BadRequestException('Cannot retry KYC in current lifecycle');
    }
    return this.start(userId, input, ip);
  }

  async simulateStub(userId: string, outcome: 'VERIFIED' | 'FAILED' | 'EXPIRED') {
    const env = getEnv();
    if (env.NODE_ENV === 'production' || env.KYC_PROVIDER !== 'stub') {
      throw new ForbiddenException('KYC simulation is disabled in production');
    }
    if (!this.provider.simulateResult) {
      throw new BadRequestException('Provider does not support simulation');
    }
    const resident = await this.requireOwnResident(userId);
    const latest = await this.prisma.db.residentKyc.findFirst({
      where: { residentId: resident.id, status: { in: ACTIVE_ATTEMPT } },
      orderBy: { createdAt: 'desc' },
    });
    if (!latest?.providerReferenceId) {
      throw new NotFoundException('No in-progress KYC attempt');
    }
    await this.provider.simulateResult(latest.providerReferenceId, outcome);
    return this.refresh(userId);
  }

  async handleWebhook(provider: string, input: KycWebhookInput) {
    if (provider !== this.provider.name) {
      throw new BadRequestException('Unknown KYC provider');
    }
    const attempt = await this.prisma.raw.residentKyc.findFirst({
      where: { providerReferenceId: input.providerReferenceId, provider },
    });
    if (!attempt) {
      throw new NotFoundException('KYC attempt not found');
    }
    await this.audit.log({
      action: 'KYC_WEBHOOK_RECEIVED',
      entityType: 'resident_kyc',
      entityId: attempt.id,
      metadata: { status: input.status, provider },
    });
    // Run under tenant context of the attempt
    return TenantContext.run({ tenantId: attempt.tenantId, bypassTenantScope: false }, async () =>
      this.applyProviderStatus(
        attempt.id,
        attempt.residentId,
        input.status,
        input.failureReason,
      ),
    );
  }

  private async applyProviderStatus(
    kycId: string,
    residentId: string,
    status: string,
    failureReason?: string,
  ) {
    const mapped = this.mapStatus(status);
    const existing = await this.prisma.raw.residentKyc.findUniqueOrThrow({ where: { id: kycId } });
    if (existing.status === KycStatus.VERIFIED) {
      return { success: true, data: existing };
    }
    if (existing.status === mapped) {
      return { success: true, data: existing };
    }

    const updated = await this.prisma.raw.residentKyc.update({
      where: { id: kycId },
      data: {
        status: mapped,
        failureReason: mapped === KycStatus.FAILED ? failureReason ?? existing.failureReason : null,
        verifiedAt: mapped === KycStatus.VERIFIED ? new Date() : existing.verifiedAt,
      },
    });

    await this.audit.log({
      action: 'KYC_STATUS_CHANGED',
      entityType: 'resident_kyc',
      entityId: kycId,
      metadata: { from: existing.status, to: mapped, residentId },
    });

    if (mapped === KycStatus.VERIFIED) {
      await this.audit.log({
        action: 'KYC_VERIFIED',
        entityType: 'resident_kyc',
        entityId: kycId,
        metadata: { residentId },
      });
      const resident = await this.prisma.raw.resident.findUniqueOrThrow({ where: { id: residentId } });
      if (resident.lifecycleStatus === ResidentLifecycleStatus.KYC_PENDING) {
        await this.lifecycle.transition({
          residentId,
          from: ResidentLifecycleStatus.KYC_PENDING,
          to: ResidentLifecycleStatus.KYC_VERIFIED,
        });
        await this.prisma.raw.resident.update({
          where: { id: residentId },
          data: { lifecycleStatus: ResidentLifecycleStatus.KYC_VERIFIED },
        });
      }

      if (this.notifications) {
        try {
          await this.notifications.dispatch({
            tenantId: existing.tenantId,
            residentId,
            type: 'KYC_VERIFIED',
            idempotencyKey: `notif:kyc_verif:${kycId}`,
            variables: {},
          });
        } catch {
          // Non-blocking
        }
      }
    } else if (mapped === KycStatus.FAILED) {
      await this.audit.log({
        action: 'KYC_FAILED',
        entityType: 'resident_kyc',
        entityId: kycId,
        metadata: { residentId, failureReason: failureReason ?? null },
      });

      if (this.notifications) {
        try {
          await this.notifications.dispatch({
            tenantId: existing.tenantId,
            residentId,
            type: 'KYC_FAILED',
            idempotencyKey: `notif:kyc_fail:${kycId}`,
            variables: {
              reason: failureReason || 'Document verification could not be completed',
            },
          });
        } catch {
          // Non-blocking
        }
      }
    }

    return { success: true, data: updated };
  }

  private mapStatus(status: string): KycStatus {
    switch (status) {
      case 'PENDING':
        return KycStatus.PENDING;
      case 'IN_PROGRESS':
        return KycStatus.IN_PROGRESS;
      case 'VERIFIED':
        return KycStatus.VERIFIED;
      case 'FAILED':
        return KycStatus.FAILED;
      case 'EXPIRED':
        return KycStatus.EXPIRED;
      default:
        throw new BadRequestException(`Unknown KYC status ${status}`);
    }
  }

  private async requireOwnResident(userId: string) {
    const resident = await this.prisma.db.resident.findFirst({ where: { userId } });
    if (!resident) throw new NotFoundException('Resident profile not found');
    return resident;
  }
}
