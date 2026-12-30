import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  Gender,
  Prisma,
  ResidentLifecycleStatus,
  StayStatus,
} from '@apnaspace/database';
import type {
  CreateEmergencyContactInput,
  InviteResidentInput,
  UpdateEmergencyContactInput,
  UpdateResidentProfileInput,
} from '@apnaspace/validation';
import { AuditService } from '../audit/audit.service';
import { pageMeta, skipTake } from '../common/pagination';
import { PrismaService } from '../prisma/prisma.service';
import { TenantContext } from '../tenant/tenant-context';
import { LifecycleService } from './lifecycle.service';
import { EntitlementsService } from '../subscriptions/entitlements.service';

@Injectable()
export class ResidentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly lifecycle: LifecycleService,
    private readonly audit: AuditService,
    private readonly entitlements: EntitlementsService,
  ) {}

  async invite(input: InviteResidentInput) {
    const tenantId = TenantContext.requireTenantId();
    await this.entitlements.assertLimit(tenantId, 'MAX_RESIDENTS');
    const existing = await this.prisma.db.resident.findFirst({
      where: { mobile: input.mobile },
      include: { profile: true },
    });
    if (existing) {
      return {
        success: true,
        data: existing,
        meta: { created: false, message: 'Resident already invited for this tenant' },
      };
    }

    const fullName = (input.fullName || input.name)?.trim();
    const cleanEmail = input.email?.trim() || undefined;
    const resident = await this.prisma.db.resident.create({
      data: {
        tenantId,
        mobile: input.mobile,
        lifecycleStatus: ResidentLifecycleStatus.INVITED,
        expectedCheckIn: input.expectedCheckIn,
        ...(fullName || cleanEmail || input.gender
          ? {
              profile: {
                create: {
                  tenantId,
                  fullName: fullName || 'Resident',
                  email: cleanEmail,
                  gender: input.gender,
                },
              },
            }
          : {}),
        ...(input.idType && (input.idNumber || input.documentStorageKey)
          ? {
              documents: {
                create: {
                  tenantId,
                  kind: input.idNumber ? `${input.idType}:${input.idNumber.trim()}` : input.idType,
                  storageKey: input.documentStorageKey || input.idNumber?.trim() || 'manual-entry',
                },
              },
            }
          : {}),
        ...(input.emergencyContactName?.trim() && input.emergencyContactPhone?.trim()
          ? {
              emergencyContacts: {
                create: {
                  tenantId,
                  name: input.emergencyContactName.trim(),
                  phone: input.emergencyContactPhone.trim(),
                  relationship: input.emergencyContactRelationship?.trim() || 'Family',
                },
              },
            }
          : {}),
      },
      include: { profile: true, documents: true, emergencyContacts: true },
    });

    await this.audit.log({
      action: 'RESIDENT_INVITED',
      entityType: 'resident',
      entityId: resident.id,
      metadata: { mobileLast4: input.mobile.slice(-4) },
    });

    return {
      success: true,
      data: resident,
      meta: { created: true },
    };
  }

  async list(query: {
    page: number;
    limit: number;
    search?: string;
    mobile?: string;
    name?: string;
    lifecycleStatus?: string;
    propertyId?: string;
    roomId?: string;
    bedId?: string;
  }) {
    const where: Prisma.ResidentWhereInput = {
      ...(query.lifecycleStatus
        ? { lifecycleStatus: query.lifecycleStatus as ResidentLifecycleStatus }
        : {}),
      ...(query.mobile ? { mobile: query.mobile } : {}),
      ...(query.name || query.search
        ? {
            OR: [
              ...(query.name
                ? [{ profile: { fullName: { contains: query.name, mode: 'insensitive' as const } } }]
                : []),
              ...(query.search
                ? [
                    { mobile: { contains: query.search } },
                    {
                      profile: {
                        fullName: { contains: query.search, mode: 'insensitive' as const },
                      },
                    },
                  ]
                : []),
            ],
          }
        : {}),
      ...(query.propertyId || query.roomId || query.bedId
        ? {
            stays: {
              some: {
                status: { in: [StayStatus.ONBOARDING, StayStatus.CHECKED_IN, StayStatus.ACTIVE] },
                ...(query.propertyId ? { propertyId: query.propertyId } : {}),
                ...(query.bedId ? { bedId: query.bedId } : {}),
                ...(query.roomId ? { bed: { roomId: query.roomId } } : {}),
              },
            },
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.db.resident.count({ where }),
      this.prisma.db.resident.findMany({
        where,
        ...skipTake(query.page, query.limit),
        orderBy: { createdAt: 'desc' },
        include: {
          profile: true,
          stays: {
            where: {
              status: { in: [StayStatus.ONBOARDING, StayStatus.CHECKED_IN, StayStatus.ACTIVE] },
            },
            take: 1,
            orderBy: { createdAt: 'desc' },
            include: {
              bed: { include: { room: true } },
              property: true,
              allocations: { where: { endsAt: null }, take: 1 },
            },
          },
        },
      }),
    ]);

    const data = items.map((r) => {
      const stay = r.stays[0];
      return {
        id: r.id,
        mobile: r.mobile,
        lifecycleStatus: r.lifecycleStatus,
        expectedCheckIn: r.expectedCheckIn,
        fullName: r.profile?.fullName ?? null,
        propertyName: stay?.property?.name ?? null,
        roomNumber: stay?.bed?.room?.number ?? null,
        bedLabel: stay?.bed?.label ?? null,
        stayId: stay?.id ?? null,
        createdAt: r.createdAt,
      };
    });

    return { success: true, data, meta: pageMeta(total, query.page, query.limit) };
  }

  async getById(id: string, viewer: { id: string; role?: string }) {
    const resident = await this.prisma.db.resident.findFirst({
      where: { id },
      include: {
        profile: true,
        emergencyContacts: true,
        stays: {
          orderBy: { createdAt: 'desc' },
          take: 3,
          include: {
            bed: {
              include: {
                room: {
                  include: { floor: { include: { building: { include: { property: true } } } } },
                },
              },
            },
            property: true,
            allocations: { where: { endsAt: null } },
          },
        },
      },
    });
    if (!resident) throw new NotFoundException('Resident not found');
    if (viewer.role === 'RESIDENT' && resident.userId !== viewer.id) {
      throw new ForbiddenException();
    }
    return { success: true, data: resident };
  }

  async getMe(userId: string) {
    const resident = await this.prisma.db.resident.findFirst({
      where: { userId },
      include: {
        profile: true,
        emergencyContacts: true,
        stays: {
          where: {
            status: {
              in: [
                StayStatus.ONBOARDING,
                StayStatus.CHECKED_IN,
                StayStatus.ACTIVE,
                StayStatus.CHECKOUT_REQUESTED,
              ],
            },
          },
          take: 1,
          orderBy: { createdAt: 'desc' },
          include: {
            bed: {
              include: {
                room: {
                  include: { floor: { include: { building: { include: { property: true } } } } },
                },
              },
            },
            property: true,
            allocations: { where: { endsAt: null }, take: 1 },
          },
        },
      },
    });
    if (!resident) throw new NotFoundException('Resident profile not found');

    // Enter profile phase after OTP without marking complete
    if (resident.lifecycleStatus === ResidentLifecycleStatus.OTP_VERIFIED) {
      await this.lifecycle.transition({
        residentId: resident.id,
        from: ResidentLifecycleStatus.OTP_VERIFIED,
        to: ResidentLifecycleStatus.PROFILE_PENDING,
      });
      const updated = await this.prisma.db.resident.update({
        where: { id: resident.id },
        data: { lifecycleStatus: ResidentLifecycleStatus.PROFILE_PENDING },
        include: {
          profile: true,
          emergencyContacts: true,
          stays: {
            where: {
              status: {
                in: [
                  StayStatus.ONBOARDING,
                  StayStatus.CHECKED_IN,
                  StayStatus.ACTIVE,
                  StayStatus.CHECKOUT_REQUESTED,
                ],
              },
            },
            take: 1,
            orderBy: { createdAt: 'desc' },
            include: {
              bed: {
                include: {
                  room: {
                    include: {
                      floor: { include: { building: { include: { property: true } } } },
                    },
                  },
                },
              },
              property: true,
              allocations: { where: { endsAt: null }, take: 1 },
            },
          },
        },
      });
      return { success: true, data: this.withOnboardingFlags(updated) };
    }

    return { success: true, data: this.withOnboardingFlags(resident) };
  }

  async updateMyProfile(userId: string, input: UpdateResidentProfileInput) {
    const resident = await this.requireOwnResident(userId);

    if (
      resident.lifecycleStatus !== ResidentLifecycleStatus.OTP_VERIFIED &&
      resident.lifecycleStatus !== ResidentLifecycleStatus.PROFILE_PENDING &&
      resident.lifecycleStatus !== ResidentLifecycleStatus.BED_ALLOCATED
    ) {
      // allow profile polish after OTP through allocated; block terminal/archived
      if (
        resident.lifecycleStatus === ResidentLifecycleStatus.ARCHIVED ||
        resident.lifecycleStatus === ResidentLifecycleStatus.CHECKED_OUT
      ) {
        throw new ForbiddenException('Cannot update profile in current lifecycle state');
      }
    }

    let nextStatus = resident.lifecycleStatus;
    if (resident.lifecycleStatus === ResidentLifecycleStatus.OTP_VERIFIED) {
      await this.lifecycle.transition({
        residentId: resident.id,
        from: ResidentLifecycleStatus.OTP_VERIFIED,
        to: ResidentLifecycleStatus.PROFILE_PENDING,
      });
      nextStatus = ResidentLifecycleStatus.PROFILE_PENDING;
    }

    const email =
      input.email === '' ? null : input.email === undefined ? undefined : input.email;

    const profile = await this.prisma.db.residentProfile.upsert({
      where: { residentId: resident.id },
      create: {
        tenantId: TenantContext.requireTenantId(),
        residentId: resident.id,
        fullName: input.fullName,
        photoKey: input.photoKey,
        dateOfBirth: input.dateOfBirth,
        gender: (input.gender as Gender | undefined) ?? Gender.UNSPECIFIED,
        email: email ?? null,
      },
      update: {
        ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
        ...(input.photoKey !== undefined ? { photoKey: input.photoKey } : {}),
        ...(input.dateOfBirth !== undefined ? { dateOfBirth: input.dateOfBirth } : {}),
        ...(input.gender !== undefined ? { gender: input.gender as Gender } : {}),
        ...(email !== undefined ? { email } : {}),
      },
    });

    if (nextStatus !== resident.lifecycleStatus) {
      await this.prisma.db.resident.update({
        where: { id: resident.id },
        data: { lifecycleStatus: nextStatus },
      });
    }

    await this.audit.log({
      action: 'RESIDENT_PROFILE_UPDATED',
      entityType: 'resident',
      entityId: resident.id,
      metadata: { fields: Object.keys(input) },
    });

    return {
      success: true,
      data: {
        profile,
        lifecycleStatus: nextStatus,
        profileComplete: Boolean(profile.fullName?.trim()),
      },
    };
  }

  async listMyEmergencyContacts(userId: string) {
    const resident = await this.requireOwnResident(userId);
    const contacts = await this.prisma.db.emergencyContact.findMany({
      where: { residentId: resident.id },
      orderBy: { name: 'asc' },
    });
    return { success: true, data: contacts };
  }

  async createMyEmergencyContact(userId: string, input: CreateEmergencyContactInput) {
    const resident = await this.requireOwnResident(userId);
    const contact = await this.prisma.db.emergencyContact.create({
      data: {
        tenantId: TenantContext.requireTenantId(),
        residentId: resident.id,
        name: input.name,
        phone: input.phone,
        relationship: input.relationship,
      },
    });
    await this.audit.log({
      action: 'EMERGENCY_CONTACT_ADDED',
      entityType: 'emergency_contact',
      entityId: contact.id,
      metadata: { residentId: resident.id },
    });
    return { success: true, data: contact };
  }

  async updateMyEmergencyContact(
    userId: string,
    contactId: string,
    input: UpdateEmergencyContactInput,
  ) {
    const resident = await this.requireOwnResident(userId);
    const existing = await this.prisma.db.emergencyContact.findFirst({
      where: { id: contactId, residentId: resident.id },
    });
    if (!existing) throw new NotFoundException('Emergency contact not found');
    const contact = await this.prisma.db.emergencyContact.update({
      where: { id: contactId },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.phone !== undefined ? { phone: input.phone } : {}),
        ...(input.relationship !== undefined ? { relationship: input.relationship } : {}),
      },
    });
    await this.audit.log({
      action: 'EMERGENCY_CONTACT_UPDATED',
      entityType: 'emergency_contact',
      entityId: contact.id,
      metadata: { residentId: resident.id },
    });
    return { success: true, data: contact };
  }

  async deleteMyEmergencyContact(userId: string, contactId: string) {
    const resident = await this.requireOwnResident(userId);
    const existing = await this.prisma.db.emergencyContact.findFirst({
      where: { id: contactId, residentId: resident.id },
    });
    if (!existing) throw new NotFoundException('Emergency contact not found');
    await this.prisma.db.emergencyContact.delete({ where: { id: contactId } });
    await this.audit.log({
      action: 'EMERGENCY_CONTACT_DELETED',
      entityType: 'emergency_contact',
      entityId: contactId,
      metadata: { residentId: resident.id },
    });
    return { success: true, data: { deleted: true } };
  }

  private async requireOwnResident(userId: string) {
    const resident = await this.prisma.db.resident.findFirst({ where: { userId } });
    if (!resident) throw new NotFoundException('Resident profile not found');
    return resident;
  }

  private withOnboardingFlags<
    T extends {
      profile: { fullName: string | null } | null;
      emergencyContacts: unknown[];
      lifecycleStatus: ResidentLifecycleStatus;
      stays: Array<{
        bed: unknown;
        property: unknown;
        allocations: unknown[];
      }>;
      expectedCheckIn: Date | null;
    },
  >(resident: T) {
    const stay = resident.stays[0];
    const profileComplete = Boolean(resident.profile?.fullName?.trim());
    const hasEmergency = resident.emergencyContacts.length > 0;
    const bedAllocated =
      resident.lifecycleStatus === ResidentLifecycleStatus.BED_ALLOCATED ||
      Boolean(stay?.allocations?.length);
    const kycVerified = resident.lifecycleStatus === ResidentLifecycleStatus.KYC_VERIFIED || bedAllocated;
    const kycPending =
      resident.lifecycleStatus === ResidentLifecycleStatus.KYC_PENDING ||
      (profileComplete && hasEmergency && !kycVerified && !bedAllocated);
    return {
      ...resident,
      onboarding: {
        profileComplete,
        emergencyContactComplete: hasEmergency,
        kycPending,
        kycVerified,
        bedAllocated,
        waitingForBed:
          profileComplete && hasEmergency && kycVerified && !bedAllocated,
        kyc: kycVerified ? 'verified' : kycPending ? 'pending' : 'not_started',
      },
    };
  }

  async listMyNotices(userId: string) {
    const resident = await this.prisma.db.resident.findFirst({
      where: { userId },
      include: {
        stays: {
          where: {
            status: {
              in: [
                StayStatus.ONBOARDING,
                StayStatus.CHECKED_IN,
                StayStatus.ACTIVE,
                StayStatus.CHECKOUT_REQUESTED,
              ],
            },
          },
          take: 1,
          include: {
            bed: {
              include: {
                room: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    if (!resident) throw new NotFoundException('Resident profile not found');

    const roomId = resident.stays[0]?.bed?.roomId;
    const floorId = resident.stays[0]?.bed?.room?.floorId;

    const notices = await this.prisma.db.notice.findMany({
      where: {
        tenantId: resident.tenantId,
        OR: [
          { targets: { none: {} } },
          { targets: { some: { scope: 'ALL' } } },
          { targets: { some: { residentId: resident.id } } },
          ...(roomId ? [{ targets: { some: { roomId } } }] : []),
          ...(floorId ? [{ targets: { some: { floorId } } }] : []),
        ],
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return { success: true, data: notices };
  }
}

