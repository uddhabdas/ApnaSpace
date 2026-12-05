import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import {
  BedStatus,
  Prisma,
  ResidentLifecycleStatus,
  RoomStatus,
  StayStatus,
} from '@apnaspace/database';
import type { AllocateBedInput } from '@apnaspace/validation';
import { PrismaService } from '../prisma/prisma.service';
import { TenantContext } from '../tenant/tenant-context';
import { LifecycleService } from './lifecycle.service';
import { NotificationsService } from '../notifications/notifications.service';
import { OutboxService } from '../outbox/outbox.service';

@Injectable()
export class AllocationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly lifecycle: LifecycleService,
    @Optional() private readonly notifications?: NotificationsService,
    @Optional() private readonly outbox?: OutboxService,
  ) { }

  async allocateBed(residentId: string, input: AllocateBedInput) {
    const tenantId = TenantContext.requireTenantId();

    const resident = await this.prisma.db.resident.findFirst({
      where: { id: residentId },
      include: {
        profile: true,
        emergencyContacts: true,
        stays: {
          where: { status: StayStatus.ONBOARDING },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });
    if (!resident) throw new NotFoundException('Resident not found');

    const allowedLifecycles: ResidentLifecycleStatus[] = [
      ResidentLifecycleStatus.PROFILE_PENDING,
      ResidentLifecycleStatus.KYC_VERIFIED,
    ];
    if (!allowedLifecycles.includes(resident.lifecycleStatus)) {
      throw new BadRequestException(
        `Cannot allocate bed when lifecycle is ${resident.lifecycleStatus}. Complete KYC verification first.`,
      );
    }

    if (!resident.profile?.fullName?.trim()) {
      throw new BadRequestException('Resident profile (full name) is required before allocation');
    }
    if (resident.emergencyContacts.length < 1) {
      throw new BadRequestException('At least one emergency contact is required before allocation');
    }

    const openAllocation = await this.prisma.db.allocation.findFirst({
      where: {
        endsAt: null,
        stay: { residentId },
      },
    });
    if (openAllocation) {
      throw new ConflictException('Resident already has an active bed allocation');
    }

    try {
      const result = await this.prisma.raw.$transaction(
        async (tx) => {
          const bed = await tx.bed.findFirst({
            where: { id: input.bedId, tenantId },
            include: {
              room: {
                include: {
                  floor: {
                    include: {
                      building: { include: { property: true } },
                    },
                  },
                },
              },
            },
          });
          if (!bed) throw new NotFoundException('Bed not found');
          if (bed.status !== BedStatus.AVAILABLE) {
            throw new ConflictException('Bed is not available');
          }
          if (bed.room.status !== RoomStatus.ACTIVE) {
            throw new BadRequestException('Room is not active');
          }
          if (bed.room.floor.building.property.tenantId !== tenantId) {
            throw new NotFoundException('Bed not found');
          }

          // Atomic claim — only one concurrent txn can flip AVAILABLE → OCCUPIED.
          const claimed = await tx.bed.updateMany({
            where: { id: bed.id, tenantId, status: BedStatus.AVAILABLE },
            data: { status: BedStatus.OCCUPIED },
          });
          if (claimed.count !== 1) {
            throw new ConflictException('Bed is not available');
          }

          const propertyId = bed.room.floor.building.propertyId;
          const rentPaise = input.rentPaise ?? bed.room.monthlyRentPaise;
          const depositPaise = input.depositPaise ?? bed.room.securityDepositPaise;
          const expectedCheckIn = input.expectedCheckIn ?? resident.expectedCheckIn ?? undefined;

          let stay = resident.stays[0]
            ? await tx.stay.findFirst({
              where: { id: resident.stays[0].id, tenantId },
            })
            : null;

          if (!stay) {
            stay = await tx.stay.create({
              data: {
                tenantId,
                residentId,
                propertyId,
                bedId: bed.id,
                status: StayStatus.ONBOARDING,
                rentPaise,
                depositPaise,
                expectedCheckout: null,
                checkInDate: null,
              },
            });
          } else {
            stay = await tx.stay.update({
              where: { id: stay.id },
              data: {
                propertyId,
                bedId: bed.id,
                rentPaise,
                depositPaise,
                status: StayStatus.ONBOARDING,
              },
            });
          }

          if (expectedCheckIn) {
            await tx.resident.update({
              where: { id: residentId },
              data: { expectedCheckIn },
            });
          }

          const allocation = await tx.allocation.create({
            data: {
              tenantId,
              stayId: stay.id,
              bedId: bed.id,
              startsAt: new Date(),
              endsAt: null,
            },
          });

          const existingDeposit = await tx.deposit.findFirst({ where: { stayId: stay.id, tenantId } });
          if (!existingDeposit && depositPaise > 0) {
            await tx.deposit.create({
              data: {
                tenantId,
                stayId: stay.id,
                amountPaise: depositPaise,
                heldPaise: 0,
                refundedPaise: 0,
              },
            });
          } else if (existingDeposit && existingDeposit.heldPaise === 0 && existingDeposit.refundedPaise === 0) {
            await tx.deposit.update({
              where: { id: existingDeposit.id },
              data: { amountPaise: depositPaise },
            });
          }

          this.lifecycle.assertCanTransition(
            resident.lifecycleStatus,
            ResidentLifecycleStatus.BED_ALLOCATED,
          );

          await tx.resident.update({
            where: { id: residentId },
            data: { lifecycleStatus: ResidentLifecycleStatus.BED_ALLOCATED },
          });

          await tx.auditLog.create({
            data: {
              tenantId,
              userId: TenantContext.get()?.userId,
              action: 'BED_ALLOCATED',
              entityType: 'allocation',
              entityId: allocation.id,
              metadata: {
                residentId,
                stayId: stay.id,
                bedId: bed.id,
                roomId: bed.roomId,
              },
            },
          });
          await tx.auditLog.create({
            data: {
              tenantId,
              userId: TenantContext.get()?.userId,
              action: 'RESIDENT_LIFECYCLE_CHANGED',
              entityType: 'resident',
              entityId: residentId,
              metadata: {
                from: resident.lifecycleStatus,
                to: ResidentLifecycleStatus.BED_ALLOCATED,
                stayId: stay.id,
                bedId: bed.id,
              },
            },
          });

          if (this.outbox) {
            await this.outbox.recordEvent(tx, {
              eventType: 'inventory.occupancy.changed',
              tenantId,
              aggregateId: bed.id,
              payload: {
                bedId: bed.id,
                roomId: bed.roomId,
                stayId: stay.id,
                residentId,
                status: BedStatus.OCCUPIED,
                timestamp: new Date().toISOString(),
              },
            });
            await this.outbox.recordEvent(tx, {
              eventType: 'resident.lifecycle.changed',
              tenantId,
              aggregateId: residentId,
              payload: {
                residentId,
                from: resident.lifecycleStatus,
                to: ResidentLifecycleStatus.BED_ALLOCATED,
              },
            });
          }
          await tx.auditLog.create({
            data: {
              tenantId,
              userId: TenantContext.get()?.userId,
              action: 'BED_STATUS_CHANGED',
              entityType: 'bed',
              entityId: bed.id,
              metadata: { from: BedStatus.AVAILABLE, to: BedStatus.OCCUPIED, via: 'allocation' },
            },
          });

          return { stay, allocation, bedId: bed.id, roomId: bed.roomId };
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );

      if (this.notifications) {
        try {
          await this.notifications.dispatch({
            tenantId,
            residentId,
            type: 'BED_ALLOCATED',
            idempotencyKey: `notif:bed_alloc:${result.allocation.id}`,
            variables: {
              roomNumber: result.roomId,
              bedLabel: result.bedId,
              monthlyRent: ((result.stay?.rentPaise ?? 0) / 100).toFixed(2),
            },
          });
          await this.notifications.dispatch({
            tenantId,
            residentId,
            type: 'RESIDENT_WELCOME',
            idempotencyKey: `notif:welcome:${residentId}`,
            variables: {
              roomNumber: result.roomId,
              bedLabel: result.bedId,
            },
          });
        } catch {
          // Non-blocking
        }
      }

      return {
        success: true,
        data: {
          stayId: result.stay.id,
          allocationId: result.allocation.id,
          bedId: result.bedId,
          roomId: result.roomId,
          lifecycleStatus: ResidentLifecycleStatus.BED_ALLOCATED,
        },
      };
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException('Bed already has an active allocation');
      }
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2034') {
        throw new ConflictException('Bed is not available');
      }
      throw err;
    }
  }

  async getStay(residentId: string) {
    await this.requireResident(residentId);
    const stay = await this.prisma.db.stay.findFirst({
      where: {
        residentId,
        status: { in: [StayStatus.ONBOARDING, StayStatus.CHECKED_IN, StayStatus.ACTIVE] },
      },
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
    });
    if (!stay) throw new NotFoundException('Stay not found');
    return { success: true, data: stay };
  }

  async getAllocation(residentId: string) {
    await this.requireResident(residentId);
    const allocation = await this.prisma.db.allocation.findFirst({
      where: {
        endsAt: null,
        stay: { residentId },
      },
      include: {
        bed: { include: { room: true } },
        stay: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    if (!allocation) throw new NotFoundException('Active allocation not found');
    return { success: true, data: allocation };
  }

  private async requireResident(id: string) {
    const resident = await this.prisma.db.resident.findFirst({ where: { id } });
    if (!resident) throw new NotFoundException('Resident not found');
    return resident;
  }

  private async isKycRequired(tenantId: string): Promise<boolean> {
    const [settings, feature] = await Promise.all([
      this.prisma.raw.tenantSettings.findUnique({ where: { tenantId } }),
      this.prisma.raw.tenantFeature.findUnique({
        where: { tenantId_key: { tenantId, key: 'kyc_enabled' } },
      }),
    ]);
    const featureOn = feature?.enabled !== false;
    const mandatory = settings?.kycMandatory !== false;
    return featureOn && mandatory;
  }
}
