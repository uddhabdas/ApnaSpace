import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import {
  BedStatus,
  CheckoutRequestStatus,
  InvoiceStatus,
  KycStatus,
  PaymentStatus,
  Prisma,
  ResidentLifecycleStatus,
  RoleCode,
  StayStatus,
} from '@apnaspace/database';
import type {
  ApproveCheckoutRequestInput,
  BedHistoryQuery,
  CheckInResidentInput,
  CheckoutRequestListQuery,
  CompleteCheckoutInput,
  RejectCheckoutRequestInput,
  ResidentCheckoutRequestInput,
} from '@apnaspace/validation';
import { getAppUrl } from '@apnaspace/config';
import { pageMeta, skipTake } from '../common/pagination';
import { PrismaService } from '../prisma/prisma.service';
import { TenantContext } from '../tenant/tenant-context';
import { LifecycleService } from './lifecycle.service';
import { NotificationsService } from '../notifications/notifications.service';
import { OutboxService } from '../outbox/outbox.service';

type Tx = Prisma.TransactionClient;
const STAYS_WITH_ACTIVE_RESIDENT: StayStatus[] = [
  StayStatus.CHECKED_IN,
  StayStatus.ACTIVE,
  StayStatus.CHECKOUT_REQUESTED,
];
const RESIDENT_ACTIVE_FOR_STAY: ResidentLifecycleStatus[] = [
  ResidentLifecycleStatus.CHECKED_IN,
  ResidentLifecycleStatus.ACTIVE,
  ResidentLifecycleStatus.CHECKOUT_REQUESTED,
];

@Injectable()
export class StayOpsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly lifecycle: LifecycleService,
    @Optional() private readonly notifications?: NotificationsService,
    @Optional() private readonly outbox?: OutboxService,
  ) {}

  // =================================================================
  // CHECK-IN
  // =================================================================

  async checkInResident(residentId: string, input: CheckInResidentInput) {
    const tenantId = TenantContext.requireTenantId();
    const ctx = TenantContext.get();
    const operatorId = ctx?.userId;
    const operatorRole = ctx?.role;

    const resident = await this.prisma.db.resident.findFirst({
      where: { id: residentId },
      include: {
        profile: true,
        kyc: true,
        stays: {
          where: {
            status: { in: [StayStatus.ONBOARDING, StayStatus.CHECKED_IN, StayStatus.ACTIVE] },
          },
          include: {
            allocations: { where: { endsAt: null }, take: 1 },
            bed: { include: { room: { include: { floor: { include: { building: { include: { property: true } } } } } } } },
            invoices: { where: { status: { not: InvoiceStatus.CANCELLED } } },
          },
          orderBy: { createdAt: 'desc' },
          take: 2,
        },
      },
    });
    if (!resident) throw new NotFoundException('Resident not found');

    const settings = await this.prisma.raw.tenantSettings.findUnique({ where: { tenantId } });
    const kycMandatory = settings?.kycMandatory !== false;
    const paymentMandatory = settings?.paymentMandatoryBeforeCheckin !== false;

    // --- Condition: KYC ---
    if (kycMandatory) {
      const hasVerified = resident.kyc.some((k) => k.status === KycStatus.VERIFIED);
      if (!hasVerified) {
        throw new BadRequestException('KYC must be verified before check-in');
      }
    }

    // --- Condition: Active ONBOARDING (or newer) stay + allocation ---
    const stay = resident.stays.find(
      (s) => s.allocations.length > 0 || s.status === StayStatus.ONBOARDING,
    );
    if (!stay || !stay.allocations.length) {
      throw new BadRequestException('Resident has no active bed allocation');
    }
    const allocation = stay.allocations[0];
    if (!stay.bedId) {
      throw new BadRequestException('Stay has no bed assigned');
    }
    const bed = stay.bed;
    if (!bed) throw new BadRequestException('Bed not found on stay');

    // --- Condition: No already-active stay ---
    const alreadyActive = resident.stays.find((s) =>
      STAYS_WITH_ACTIVE_RESIDENT.includes(s.status as StayStatus),
    );
    if (alreadyActive && alreadyActive.id !== stay.id) {
      throw new ConflictException('Resident already has an active stay');
    }
    if (
      alreadyActive?.id === stay.id &&
      (stay.status === StayStatus.CHECKED_IN || stay.status === StayStatus.ACTIVE)
    ) {
      throw new ConflictException('Resident is already checked in');
    }

    // --- Condition: lifecycle must be READY_FOR_CHECKIN OR conditions for BED_ALLOCATED/onwards + (payment satisfied when mandatory) ---
    const lifecycleOk =
      resident.lifecycleStatus === ResidentLifecycleStatus.READY_FOR_CHECKIN ||
      resident.lifecycleStatus === ResidentLifecycleStatus.BED_ALLOCATED ||
      resident.lifecycleStatus === ResidentLifecycleStatus.PAYMENT_PENDING ||
      resident.lifecycleStatus === ResidentLifecycleStatus.AGREEMENT_PENDING;
    if (!lifecycleOk) {
      throw new BadRequestException(
        `Resident lifecycle ${resident.lifecycleStatus} is not eligible for check-in`,
      );
    }

    if (paymentMandatory) {
      // Any non-cancelled invoice that is not PAID / not fully paid blocks check-in
      const unpaid = stay.invoices.some(
        (inv) =>
          inv.status === InvoiceStatus.ISSUED ||
          inv.status === InvoiceStatus.PARTIALLY_PAID ||
          inv.status === InvoiceStatus.OVERDUE,
      );
      if (unpaid) {
        throw new BadRequestException(
          'Outstanding invoices must be paid before check-in (payment mandatory before check-in)',
        );
      }
      // If lifecycle hasn't reached READY_FOR_CHECKIN yet but invoices are all paid, allow anyway
      // (payment success handler sets this, but we handle race/edge here)
    }

    const checkInAt = input.checkInAt ?? new Date();

    try {
      const result = await this.prisma.raw.$transaction(
        async (tx) => {
          // Lock: update stay ONBOARDING/CHECKOUT_REQUESTED/etc → ACTIVE atomically
          const stayUpdated = await tx.stay.updateMany({
            where: {
              id: stay.id,
              tenantId,
              status: { in: [StayStatus.ONBOARDING, StayStatus.CHECKOUT_REQUESTED] },
            },
            data: {
              status: StayStatus.ACTIVE,
              checkInDate: checkInAt,
            },
          });
          if (stayUpdated.count !== 1) {
            // Re-check: maybe already ACTIVE/CHECKED_IN
            const cur = await tx.stay.findUnique({ where: { id: stay.id } });
            if (
              cur?.status === StayStatus.CHECKED_IN ||
              cur?.status === StayStatus.ACTIVE
            ) {
              throw new ConflictException('Resident is already checked in');
            }
            throw new ConflictException('Stay state changed concurrently');
          }

          // Resident lifecycle: READY_... → ACTIVE
          const residentUpdated = await tx.resident.updateMany({
            where: {
              id: residentId,
              tenantId,
              lifecycleStatus: { notIn: RESIDENT_ACTIVE_FOR_STAY },
            },
            data: { lifecycleStatus: ResidentLifecycleStatus.ACTIVE },
          });
          if (residentUpdated.count !== 1) {
            const cur = await tx.resident.findUnique({ where: { id: residentId } });
            if (
              cur &&
              (cur.lifecycleStatus === ResidentLifecycleStatus.CHECKED_IN ||
                cur.lifecycleStatus === ResidentLifecycleStatus.ACTIVE)
            ) {
              throw new ConflictException('Resident is already checked in');
            }
            throw new ConflictException('Resident lifecycle changed concurrently');
          }

          // Ensure bed is OCCUPIED (allocation service should have done this, but make resilient)
          await tx.bed.updateMany({
            where: { id: bed.id, tenantId, status: { not: BedStatus.OCCUPIED } },
            data: { status: BedStatus.OCCUPIED },
          });

          const checkInEvent = await tx.checkInEvent.create({
            data: {
              tenantId,
              stayId: stay.id,
              occurredAt: checkInAt,
              notes: input.notes ?? null,
              operatorId,
              operatorRole,
            },
          });

          await tx.auditLog.createMany({
            data: [
              {
                tenantId,
                userId: operatorId,
                action: 'CHECKIN_COMPLETED',
                entityType: 'stay',
                entityId: stay.id,
                metadata: {
                  residentId,
                  bedId: bed.id,
                  allocationId: allocation.id,
                  checkInAt,
                  notes: input.notes ?? null,
                } as Prisma.InputJsonValue,
              },
              {
                tenantId,
                userId: operatorId,
                action: 'STAY_STATUS_CHANGED',
                entityType: 'stay',
                entityId: stay.id,
                metadata: {
                  from: stay.status,
                  to: StayStatus.ACTIVE,
                  residentId,
                } as Prisma.InputJsonValue,
              },
              {
                tenantId,
                userId: operatorId,
                action: 'BED_OCCUPANCY_CHANGED',
                entityType: 'bed',
                entityId: bed.id,
                metadata: {
                  status: BedStatus.OCCUPIED,
                  residentId,
                  stayId: stay.id,
                  via: 'checkin',
                } as Prisma.InputJsonValue,
              },
              {
                tenantId,
                userId: operatorId,
                action: 'RESIDENT_LIFECYCLE_CHANGED',
                entityType: 'resident',
                entityId: residentId,
                metadata: {
                  from: resident.lifecycleStatus,
                  to: ResidentLifecycleStatus.ACTIVE,
                  stayId: stay.id,
                } as Prisma.InputJsonValue,
              },
            ],
          });

          const finalStay = await tx.stay.findUnique({
            where: { id: stay.id },
            include: {
              resident: { include: { profile: true } },
              bed: { include: { room: { include: { floor: { include: { building: true } } } } } },
            },
          });

          return { stay: finalStay, checkInEvent, lifecycleFrom: resident.lifecycleStatus };
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );

      if (this.notifications && residentId) {
        try {
          await this.notifications.dispatch({
            tenantId,
            residentId,
            type: 'CHECKIN_COMPLETED',
            idempotencyKey: `notif:checkin:${result.checkInEvent.id}`,
            variables: {
              roomNumber: result.stay?.bed?.room?.number || 'TBD',
              bedLabel: result.stay?.bed?.label || 'TBD',
            },
          });
        } catch {
          // Non-blocking
        }
      }

      return {
        success: true as const,
        data: {
          stayId: result.stay?.id,
          status: result.stay?.status,
          checkInAt,
          residentLifecycleStatus: ResidentLifecycleStatus.ACTIVE,
          bedId: result.stay?.bedId,
          checkInEventId: result.checkInEvent.id,
          was: { lifecycleFrom: result.lifecycleFrom },
        },
      };
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2034') {
        throw new ConflictException('Concurrent operation prevented check-in');
      }
      throw err;
    }
  }

  // =================================================================
  // STAY queries
  // =================================================================

  async getResidentStay(residentId: string, viewer?: { id: string; role?: string }) {
    const resident = await this.requireResident(residentId);
    if (viewer?.role === 'RESIDENT' && resident.userId !== viewer.id) {
      throw new ForbiddenException();
    }
    const stay = await this.prisma.db.stay.findFirst({
      where: {
        residentId,
        status: { in: [StayStatus.ONBOARDING, ...STAYS_WITH_ACTIVE_RESIDENT, StayStatus.CHECKED_OUT] },
      },
      orderBy: [{ checkInDate: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }],
      take: 1,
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
        invoices: { orderBy: { createdAt: 'desc' }, take: 20, include: { items: true } },
        deposits: true,
        checkoutRequests: { orderBy: { createdAt: 'desc' }, take: 5 },
        checkIns: { orderBy: { occurredAt: 'desc' }, take: 1 },
        checkOuts: { orderBy: { occurredAt: 'desc' }, take: 1 },
        finalSettlement: true,
      },
    });
    if (!stay) throw new NotFoundException('Stay not found for resident');
    return { success: true as const, data: stay };
  }

  async getMyStay(userId: string) {
    const resident = await this.prisma.db.resident.findFirst({ where: { userId } });
    if (!resident) throw new NotFoundException('Resident profile not found');
    return this.getResidentStay(resident.id, { id: userId, role: 'RESIDENT' });
  }

  // =================================================================
  // CHECKOUT REQUEST (resident)
  // =================================================================

  async requestCheckout(userId: string, input: ResidentCheckoutRequestInput) {
    const tenantId = TenantContext.requireTenantId();
    const now = new Date();
    if (input.expectedCheckoutDate.getTime() < now.getTime() - 1000 * 60 * 60 * 24) {
      // allow same-day but not days in past (allow small TZ slack: 24h in past is ok)
      // Actually: expected date must be >= today-start
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (input.expectedCheckoutDate.getTime() < today.getTime()) {
        throw new BadRequestException('Expected checkout date cannot be in the past');
      }
    }

    const resident = await this.prisma.db.resident.findFirst({
      where: { userId },
      include: {
        stays: {
          where: { status: { in: STAYS_WITH_ACTIVE_RESIDENT } },
          take: 1,
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    if (!resident) throw new NotFoundException('Resident profile not found');

    const stay = resident.stays[0];
    if (!stay) {
      throw new BadRequestException('Resident has no active stay to request checkout for');
    }
    if (resident.lifecycleStatus === ResidentLifecycleStatus.CHECKED_OUT) {
      throw new BadRequestException('Resident is already checked out');
    }

    // Active checkout request check
    const openReq = await this.prisma.db.checkoutRequest.findFirst({
      where: {
        tenantId,
        residentId: resident.id,
        stayId: stay.id,
        status: { in: [CheckoutRequestStatus.REQUESTED, CheckoutRequestStatus.APPROVED] },
      },
    });
    if (openReq) {
      throw new ConflictException('An active checkout request already exists');
    }

    try {
      const created = await this.prisma.raw.$transaction(
        async (tx) => {
          const req = await tx.checkoutRequest.create({
            data: {
              tenantId,
              residentId: resident.id,
              stayId: stay.id,
              requestedDate: now,
              expectedCheckoutDate: input.expectedCheckoutDate,
              reason: input.reason ?? null,
              comment: input.notes ?? null,
              status: CheckoutRequestStatus.REQUESTED,
              createdById: userId,
              createdByRole: RoleCode.RESIDENT,
            },
          });

          // Resident → CHECKOUT_REQUESTED, Stay → CHECKOUT_REQUESTED
          await tx.resident.updateMany({
            where: {
              id: resident.id,
              tenantId,
              lifecycleStatus: { in: RESIDENT_ACTIVE_FOR_STAY },
            },
            data: { lifecycleStatus: ResidentLifecycleStatus.CHECKOUT_REQUESTED },
          });

          await tx.stay.updateMany({
            where: {
              id: stay.id,
              tenantId,
              status: { in: [StayStatus.CHECKED_IN, StayStatus.ACTIVE] },
            },
            data: { status: StayStatus.CHECKOUT_REQUESTED },
          });

          await tx.auditLog.createMany({
            data: [
              {
                tenantId,
                userId,
                action: 'CHECKOUT_REQUESTED',
                entityType: 'checkout_request',
                entityId: req.id,
                metadata: {
                  residentId: resident.id,
                  stayId: stay.id,
                  expectedCheckoutDate: input.expectedCheckoutDate,
                  reason: input.reason ?? null,
                } as Prisma.InputJsonValue,
              },
              {
                tenantId,
                userId,
                action: 'STAY_STATUS_CHANGED',
                entityType: 'stay',
                entityId: stay.id,
                metadata: { from: stay.status, to: StayStatus.CHECKOUT_REQUESTED } as Prisma.InputJsonValue,
              },
              {
                tenantId,
                userId,
                action: 'RESIDENT_LIFECYCLE_CHANGED',
                entityType: 'resident',
                entityId: resident.id,
                metadata: {
                  from: resident.lifecycleStatus,
                  to: ResidentLifecycleStatus.CHECKOUT_REQUESTED,
                } as Prisma.InputJsonValue,
              },
            ],
          });

          return req;
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );

      if (this.notifications) {
        try {
          await this.notifications.dispatch({
            tenantId,
            residentId: resident.id,
            type: 'CHECKOUT_REQUESTED',
            idempotencyKey: `notif:co_req:${created.id}`,
            variables: {
              plannedCheckoutDate: input.expectedCheckoutDate,
            },
          });
        } catch {
          // Non-blocking
        }
      }

      return { success: true as const, data: created };
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2034') {
        throw new ConflictException('Concurrent operation prevented checkout request');
      }
      throw err;
    }
  }

  async getMyCheckoutRequest(userId: string) {
    const resident = await this.prisma.db.resident.findFirst({ where: { userId } });
    if (!resident) throw new NotFoundException('Resident profile not found');
    const req = await this.prisma.db.checkoutRequest.findFirst({
      where: {
        residentId: resident.id,
        status: { in: [CheckoutRequestStatus.REQUESTED, CheckoutRequestStatus.APPROVED] },
      },
      orderBy: { createdAt: 'desc' },
      include: {
        stay: { include: { bed: { include: { room: true } }, property: true, finalSettlement: true } },
      },
    });
    if (!req) throw new NotFoundException('No active checkout request');
    return { success: true as const, data: req };
  }

  // =================================================================
  // CHECKOUT REQUESTS (manager/owner list + actions)
  // =================================================================

  async listCheckoutRequests(query: CheckoutRequestListQuery) {
    const tenantId = TenantContext.requireTenantId();
    const where: Prisma.CheckoutRequestWhereInput = {
      tenantId,
      ...(query.status ? { status: query.status as CheckoutRequestStatus } : {}),
      ...(query.residentId ? { residentId: query.residentId } : {}),
      ...(query.fromExpectedDate
        ? { expectedCheckoutDate: { gte: query.fromExpectedDate } }
        : {}),
      ...(query.toExpectedDate
        ? { expectedCheckoutDate: { lte: query.toExpectedDate } }
        : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.db.checkoutRequest.count({ where }),
      this.prisma.db.checkoutRequest.findMany({
        where,
        ...skipTake(query.page, query.limit),
        orderBy: [
          { status: 'asc' },
          { expectedCheckoutDate: 'asc' },
          { createdAt: 'desc' },
        ],
        include: {
          resident: { include: { profile: true } },
          stay: {
            include: {
              bed: { include: { room: { include: { floor: { include: { building: true } } } } } },
              property: true,
              invoices: true,
              deposits: true,
              finalSettlement: true,
            },
          },
          createdBy: true,
          approvedBy: true,
          rejectedBy: true,
          completedBy: true,
          settlement: true,
        },
      }),
    ]);

    return {
      success: true as const,
      data: items,
      meta: pageMeta(total, query.page, query.limit),
    };
  }

  async getCheckoutRequest(id: string) {
    const tenantId = TenantContext.requireTenantId();
    const req = await this.prisma.db.checkoutRequest.findFirst({
      where: { id, tenantId },
      include: {
        resident: { include: { profile: true } },
        stay: {
          include: {
            bed: { include: { room: { include: { floor: { include: { building: { include: { property: true } } } } } } } },
            property: true,
            invoices: { include: { items: true } },
            deposits: true,
            finalSettlement: true,
          },
        },
        createdBy: true,
        approvedBy: true,
        rejectedBy: true,
        completedBy: true,
        settlement: true,
      },
    });
    if (!req) throw new NotFoundException('Checkout request not found');
    return { success: true as const, data: req };
  }

  async approveCheckoutRequest(id: string, _input: ApproveCheckoutRequestInput) {
    const tenantId = TenantContext.requireTenantId();
    const ctx = TenantContext.get();
    const actorId = ctx?.userId;
    const actorRole = ctx?.role;

    if (!actorId) throw new ForbiddenException();

    const req = await this.prisma.db.checkoutRequest.findFirst({
      where: { id, tenantId },
      include: { resident: true, stay: true },
    });
    if (!req) throw new NotFoundException('Checkout request not found');
    if (req.status !== CheckoutRequestStatus.REQUESTED) {
      throw new BadRequestException(`Cannot approve request in status ${req.status}`);
    }
    if (req.createdById === actorId && actorRole === RoleCode.RESIDENT) {
      throw new ForbiddenException('Resident cannot approve their own checkout request');
    }

    try {
      const updated = await this.prisma.raw.$transaction(
        async (tx) => {
          const rows = await tx.checkoutRequest.updateMany({
            where: { id, tenantId, status: CheckoutRequestStatus.REQUESTED },
            data: {
              status: CheckoutRequestStatus.APPROVED,
              approvedById: actorId,
              approvedAt: new Date(),
            },
          });
          if (rows.count !== 1) throw new ConflictException('Request status changed concurrently');

          await tx.auditLog.create({
            data: {
              tenantId,
              userId: actorId,
              action: 'CHECKOUT_APPROVED',
              entityType: 'checkout_request',
              entityId: id,
              metadata: {
                residentId: req.residentId,
                stayId: req.stayId,
                expectedCheckoutDate: req.expectedCheckoutDate,
                approvedBy: actorId,
              } as Prisma.InputJsonValue,
            },
          });

          return tx.checkoutRequest.findUnique({ where: { id } });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );

      if (this.notifications && req.residentId) {
        try {
          await this.notifications.dispatch({
            tenantId,
            residentId: req.residentId,
            type: 'CHECKOUT_APPROVED',
            idempotencyKey: `notif:co_appr:${id}`,
            variables: {
              plannedCheckoutDate: req.expectedCheckoutDate.toISOString().split('T')[0],
            },
          });
        } catch {
          // Non-blocking
        }
      }

      return { success: true as const, data: updated };
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2034') {
        throw new ConflictException('Concurrent operation prevented approval');
      }
      throw err;
    }
  }

  async rejectCheckoutRequest(id: string, input: RejectCheckoutRequestInput) {
    const tenantId = TenantContext.requireTenantId();
    const ctx = TenantContext.get();
    const actorId = ctx?.userId;
    const actorRole = ctx?.role;

    if (!actorId) throw new ForbiddenException();

    const req = await this.prisma.db.checkoutRequest.findFirst({
      where: { id, tenantId },
      include: { resident: true, stay: true },
    });
    if (!req) throw new NotFoundException('Checkout request not found');
    if (req.status !== CheckoutRequestStatus.REQUESTED) {
      throw new BadRequestException(`Cannot reject request in status ${req.status}`);
    }
    if (req.createdById === actorId && actorRole === RoleCode.RESIDENT) {
      throw new ForbiddenException('Resident cannot reject their own request (reject is manager action)');
    }

    try {
      const updated = await this.prisma.raw.$transaction(
        async (tx) => {
          const rows = await tx.checkoutRequest.updateMany({
            where: { id, tenantId, status: CheckoutRequestStatus.REQUESTED },
            data: {
              status: CheckoutRequestStatus.REJECTED,
              rejectedById: actorId,
              rejectedAt: new Date(),
              rejectReason: input.rejectReason,
            },
          });
          if (rows.count !== 1) throw new ConflictException('Request status changed concurrently');

          // Revert resident/stay back to ACTIVE
          await tx.resident.updateMany({
            where: {
              id: req.residentId,
              tenantId,
              lifecycleStatus: ResidentLifecycleStatus.CHECKOUT_REQUESTED,
            },
            data: { lifecycleStatus: ResidentLifecycleStatus.ACTIVE },
          });
          await tx.stay.updateMany({
            where: {
              id: req.stayId,
              tenantId,
              status: StayStatus.CHECKOUT_REQUESTED,
            },
            data: { status: StayStatus.ACTIVE },
          });

          await tx.auditLog.createMany({
            data: [
              {
                tenantId,
                userId: actorId,
                action: 'CHECKOUT_REJECTED',
                entityType: 'checkout_request',
                entityId: id,
                metadata: {
                  residentId: req.residentId,
                  stayId: req.stayId,
                  rejectReason: input.rejectReason,
                } as Prisma.InputJsonValue,
              },
              {
                tenantId,
                userId: actorId,
                action: 'STAY_STATUS_CHANGED',
                entityType: 'stay',
                entityId: req.stayId,
                metadata: { from: StayStatus.CHECKOUT_REQUESTED, to: StayStatus.ACTIVE } as Prisma.InputJsonValue,
              },
              {
                tenantId,
                userId: actorId,
                action: 'RESIDENT_LIFECYCLE_CHANGED',
                entityType: 'resident',
                entityId: req.residentId,
                metadata: {
                  from: ResidentLifecycleStatus.CHECKOUT_REQUESTED,
                  to: ResidentLifecycleStatus.ACTIVE,
                } as Prisma.InputJsonValue,
              },
            ],
          });

          return tx.checkoutRequest.findUnique({ where: { id } });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );

      if (this.notifications && req.residentId) {
        try {
          await this.notifications.dispatch({
            tenantId,
            residentId: req.residentId,
            type: 'CHECKOUT_REJECTED',
            idempotencyKey: `notif:co_rej:${id}`,
            variables: {
              reason: input.rejectReason,
            },
          });
        } catch {
          // Non-blocking
        }
      }

      return { success: true as const, data: updated };
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2034') {
        throw new ConflictException('Concurrent operation prevented rejection');
      }
      throw err;
    }
  }

  // =================================================================
  // COMPLETE CHECKOUT + FINAL SETTLEMENT
  // =================================================================

  async completeCheckout(
    checkoutRequestId: string,
    input: CompleteCheckoutInput,
  ) {
    const tenantId = TenantContext.requireTenantId();
    const ctx = TenantContext.get();
    const actorId = ctx?.userId;
    const actorRole = ctx?.role;
    const operatorRole = actorRole as any;
    if (!actorId) throw new ForbiddenException();

    const request = await this.prisma.db.checkoutRequest.findFirst({
      where: { id: checkoutRequestId, tenantId },
      include: {
        stay: {
          include: {
            bed: true,
            allocations: { where: { endsAt: null }, take: 1 },
            invoices: { where: { status: { not: InvoiceStatus.CANCELLED } }, include: { items: true } },
            deposits: true,
            resident: true,
          },
        },
      },
    });
    if (!request) throw new NotFoundException('Checkout request not found');
    if (
      request.status !== CheckoutRequestStatus.APPROVED &&
      request.status !== CheckoutRequestStatus.REQUESTED
    ) {
      throw new BadRequestException(
        `Cannot complete checkout from status ${request.status}. Must be APPROVED (or REQUESTED for manager direct complete).`,
      );
    }
    if (request.createdById === actorId && actorRole === RoleCode.RESIDENT) {
      throw new ForbiddenException('Resident cannot complete their own checkout');
    }

    const stay = request.stay;
    if (!stay) throw new NotFoundException('Stay associated with request not found');
    if (!stay.bedId) throw new BadRequestException('Stay has no bed assigned');
    if (!stay.allocations.length) {
      throw new BadRequestException('Stay has no active allocation');
    }
    const allocation = stay.allocations[0];
    const actualCheckoutAt = input.actualCheckoutAt ?? new Date();

    const settlement = await this.calculateSettlement(txForRead(stay, this.prisma));

    try {
      const result = await this.prisma.raw.$transaction(
        async (tx) => {
          // 1. Atomic claim: Stay status CHECKOUT_REQUESTED/ACTIVE → CHECKED_OUT
          const stayUpdateCount = await tx.stay.updateMany({
            where: {
              id: stay.id,
              tenantId,
              status: {
                in: [
                  StayStatus.CHECKOUT_REQUESTED,
                  StayStatus.ACTIVE,
                  StayStatus.CHECKED_IN,
                ],
              },
            },
            data: {
              status: StayStatus.CHECKED_OUT,
              actualCheckout: actualCheckoutAt,
            },
          });
          if (stayUpdateCount.count !== 1) {
            const cur = await tx.stay.findUnique({ where: { id: stay.id } });
            if (cur?.status === StayStatus.CHECKED_OUT) {
              throw new ConflictException('Stay is already checked out');
            }
            throw new ConflictException('Stay state changed concurrently');
          }

          // 2. Allocation close
          await tx.allocation.updateMany({
            where: { id: allocation.id, tenantId, endsAt: null },
            data: { endsAt: actualCheckoutAt },
          });

          // 3. Bed release (OCCUPIED → AVAILABLE only)
          await tx.bed.updateMany({
            where: { id: stay.bedId!, tenantId, status: BedStatus.OCCUPIED },
            data: { status: BedStatus.AVAILABLE },
          });

          // 4. Resident lifecycle → CHECKED_OUT
          const residentUpdateCount = await tx.resident.updateMany({
            where: {
              id: stay.residentId,
              tenantId,
              lifecycleStatus: { not: ResidentLifecycleStatus.CHECKED_OUT },
            },
            data: { lifecycleStatus: ResidentLifecycleStatus.CHECKED_OUT },
          });
          if (residentUpdateCount.count !== 1) {
            const cur = await tx.resident.findUnique({ where: { id: stay.residentId } });
            if (cur?.lifecycleStatus === ResidentLifecycleStatus.CHECKED_OUT) {
              throw new ConflictException('Resident is already checked out');
            }
          }

          // 5. Create FinalSettlement
          const fs = await tx.finalSettlement.create({
            data: {
              tenantId,
              stayId: stay.id,
              checkoutRequestId: request.id,
              totalRentDuePaise: settlement.totalRentDuePaise,
              totalOtherChargesPaise: settlement.totalOtherChargesPaise,
              totalInvoicePaise: settlement.totalInvoicePaise,
              totalPaymentsPaise: settlement.totalPaymentsPaise,
              depositAmountPaise: settlement.depositAmountPaise,
              depositHeldPaise: settlement.depositHeldPaise,
              depositRefundablePaise: settlement.depositRefundablePaise,
              depositRefundedPaise: settlement.depositRefundedPaise,
              outstandingAmountPaise: settlement.outstandingAmountPaise,
              refundDueAmountPaise: settlement.refundDueAmountPaise,
              netPayableByResidentPaise: settlement.netPayableByResidentPaise,
              netRefundableToResidentPaise: settlement.netRefundableToResidentPaise,
              notes: input.notes ?? null,
              metadata: {
                operatorId: actorId,
                operatorRole,
                completedAt: actualCheckoutAt,
                expectedCheckoutDate: request.expectedCheckoutDate,
                invoices: settlement._debugInvoiceCount,
                payments: settlement._debugPaymentCount,
              } as Prisma.InputJsonValue,
            },
          });

          // 6. Checkout request → COMPLETED + settlement link
          await tx.checkoutRequest.updateMany({
            where: { id: request.id, tenantId },
            data: {
              status: CheckoutRequestStatus.COMPLETED,
              completedById: actorId,
              completedAt: actualCheckoutAt,
              settlementId: fs.id,
            },
          });

          // 7. CheckOutEvent
          const coEvent = await tx.checkOutEvent.create({
            data: {
              tenantId,
              stayId: stay.id,
              occurredAt: actualCheckoutAt,
              notes: input.notes ?? null,
              operatorId: actorId,
              operatorRole,
            },
          });

          // 8. Audit events
          await tx.auditLog.createMany({
            data: [
              {
                tenantId,
                userId: actorId,
                action: 'CHECKOUT_COMPLETED',
                entityType: 'stay',
                entityId: stay.id,
                metadata: {
                  residentId: stay.residentId,
                  bedId: stay.bedId,
                  allocationId: allocation.id,
                  actualCheckoutAt,
                  expectedCheckoutDate: request.expectedCheckoutDate,
                  checkoutRequestId: request.id,
                } as Prisma.InputJsonValue,
              },
              {
                tenantId,
                userId: actorId,
                action: 'FINAL_SETTLEMENT_CREATED',
                entityType: 'final_settlement',
                entityId: fs.id,
                metadata: {
                  stayId: stay.id,
                  checkoutRequestId: request.id,
                  totalInvoicePaise: fs.totalInvoicePaise,
                  totalPaymentsPaise: fs.totalPaymentsPaise,
                  outstandingAmountPaise: fs.outstandingAmountPaise,
                  netPayableByResidentPaise: fs.netPayableByResidentPaise,
                  netRefundableToResidentPaise: fs.netRefundableToResidentPaise,
                  depositRefundablePaise: fs.depositRefundablePaise,
                } as Prisma.InputJsonValue,
              },
              {
                tenantId,
                userId: actorId,
                action: 'STAY_STATUS_CHANGED',
                entityType: 'stay',
                entityId: stay.id,
                metadata: { from: request.stay?.status, to: StayStatus.CHECKED_OUT } as Prisma.InputJsonValue,
              },
              {
                tenantId,
                userId: actorId,
                action: 'BED_OCCUPANCY_CHANGED',
                entityType: 'bed',
                entityId: stay.bedId,
                metadata: {
                  status: BedStatus.AVAILABLE,
                  residentId: stay.residentId,
                  stayId: stay.id,
                  via: 'checkout',
                } as Prisma.InputJsonValue,
              },
              {
                tenantId,
                userId: actorId,
                action: 'RESIDENT_LIFECYCLE_CHANGED',
                entityType: 'resident',
                entityId: stay.residentId,
                metadata: {
                  from: request.stay?.resident?.lifecycleStatus,
                  to: ResidentLifecycleStatus.CHECKED_OUT,
                  stayId: stay.id,
                } as Prisma.InputJsonValue,
              },
            ],
          });

          if (this.outbox) {
            await this.outbox.recordEvent(tx, {
              eventType: 'stay.checkout.completed',
              tenantId,
              aggregateId: stay.id,
              payload: {
                stayId: stay.id,
                residentId: stay.residentId,
                bedId: stay.bedId,
                settlementId: fs.id,
                startedAt: stay.checkInDate ?? stay.createdAt,
                endedAt: actualCheckoutAt,
                depositAmount: fs.depositAmountPaise,
              },
            });
            if (stay.bedId) {
              await this.outbox.recordEvent(tx, {
                eventType: 'inventory.occupancy.changed',
                tenantId,
                aggregateId: stay.bedId,
                payload: {
                  bedId: stay.bedId,
                  stayId: stay.id,
                  residentId: stay.residentId,
                  status: BedStatus.AVAILABLE,
                  timestamp: actualCheckoutAt.toISOString(),
                },
              });
            }
            await this.outbox.recordEvent(tx, {
              eventType: 'resident.lifecycle.changed',
              tenantId,
              aggregateId: stay.residentId,
              payload: {
                residentId: stay.residentId,
                from: request.stay?.resident?.lifecycleStatus,
                to: ResidentLifecycleStatus.CHECKED_OUT,
              },
            });
          }

          return {
            finalSettlement: fs,
            checkOutEventId: coEvent.id,
          };
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );

      if (this.notifications && stay.residentId) {
        try {
          await this.notifications.dispatch({
            tenantId,
            residentId: stay.residentId,
            type: 'CHECKOUT_COMPLETED',
            idempotencyKey: `notif:co_done:${stay.id}`,
            variables: {},
          });
          await this.notifications.dispatch({
            tenantId,
            residentId: stay.residentId,
            type: 'FINAL_SETTLEMENT_AVAILABLE',
            idempotencyKey: `notif:co_settle:${result.finalSettlement.id}`,
            variables: {
              depositAmount: (result.finalSettlement.depositAmountPaise / 100).toFixed(2),
              deductions: (result.finalSettlement.totalOtherChargesPaise / 100).toFixed(2),
              netAmount:
                result.finalSettlement.netRefundableToResidentPaise > 0
                  ? (result.finalSettlement.netRefundableToResidentPaise / 100).toFixed(2)
                  : (-result.finalSettlement.netPayableByResidentPaise / 100).toFixed(2),
              settlementUrl: `${getAppUrl()}/resident/settlement`,
            },
          });
        } catch {
          // Non-blocking
        }
      }

      return {
        success: true as const,
        data: {
          stayId: stay.id,
          status: StayStatus.CHECKED_OUT,
          actualCheckoutAt,
          settlement: result.finalSettlement,
          checkOutEventId: result.checkOutEventId,
          financiallySettled:
            result.finalSettlement.outstandingAmountPaise === 0,
          outstandingPaise: result.finalSettlement.outstandingAmountPaise,
          refundablePaise: result.finalSettlement.netRefundableToResidentPaise,
        },
      };
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2034') {
        throw new ConflictException('Concurrent operation prevented checkout completion');
      }
      throw err;
    }
  }

  // =================================================================
  // SETTLEMENT CALCULATION (pure-ish, does not write)
  // =================================================================

  async previewSettlement(stayId: string) {
    const tenantId = TenantContext.requireTenantId();
    const stay = await this.prisma.db.stay.findFirst({
      where: { id: stayId, tenantId },
      include: {
        invoices: {
          where: { status: { not: InvoiceStatus.CANCELLED } },
          include: { items: true },
        },
        deposits: true,
        resident: true,
      },
    });
    if (!stay) throw new NotFoundException('Stay not found');
    const s = await this.calculateSettlement(txForRead(stay, this.prisma));
    const { _debugInvoiceCount, _debugPaymentCount, ...numbers } = s;
    return { success: true as const, data: numbers, meta: { invoices: _debugInvoiceCount, payments: _debugPaymentCount } };
  }

  async getMySettlement(userId: string) {
    const resident = await this.prisma.db.resident.findFirst({
      where: { userId },
      include: {
        stays: {
          where: { status: { in: [StayStatus.CHECKED_OUT, ...STAYS_WITH_ACTIVE_RESIDENT] } },
          orderBy: { createdAt: 'desc' },
          take: 1,
          include: { finalSettlement: true, invoices: true, deposits: true },
        },
      },
    });
    if (!resident) throw new NotFoundException('Resident profile not found');
    const stay = resident.stays[0];
    if (!stay) throw new NotFoundException('No stay found');
    if (!stay.finalSettlement) {
      const preview = await this.previewSettlement(stay.id);
      return {
        success: true as const,
        data: {
          settlement: null,
          preview: preview.data,
          settled: false,
        },
      };
    }
    return {
      success: true as const,
      data: { settlement: stay.finalSettlement, preview: null, settled: true },
    };
  }

  // =================================================================
  // BED HISTORY (permanent occupancy history)
  // =================================================================

  async getBedHistory(bedId: string, query: BedHistoryQuery) {
    const tenantId = TenantContext.requireTenantId();

    const bed = await this.prisma.db.bed.findFirst({
      where: { id: bedId, tenantId },
      include: { room: { include: { floor: { include: { building: { include: { property: true } } } } } } },
    });
    if (!bed) throw new NotFoundException('Bed not found');

    const where: Prisma.StayWhereInput = {
      tenantId,
      bedId,
      status: { in: [StayStatus.CHECKED_IN, StayStatus.ACTIVE, StayStatus.CHECKOUT_REQUESTED, StayStatus.CHECKED_OUT] },
      checkInDate: { not: null },
    };

    const [total, items] = await Promise.all([
      this.prisma.db.stay.count({ where }),
      this.prisma.db.stay.findMany({
        where,
        ...skipTake(query.page, query.limit),
        orderBy: [
          { checkInDate: { sort: 'desc', nulls: 'last' } },
          { createdAt: 'desc' },
        ],
        include: {
          resident: {
            include: { profile: true },
          },
          allocations: { orderBy: { startsAt: 'asc' } },
          checkoutRequests: { orderBy: { createdAt: 'desc' }, take: 3 },
        },
      }),
    ]);

    const rows = items.map((s) => {
      const expectedCheckoutDate =
        s.checkoutRequests.find(
          (r) =>
            r.status === CheckoutRequestStatus.APPROVED ||
            r.status === CheckoutRequestStatus.COMPLETED ||
            r.status === CheckoutRequestStatus.REQUESTED,
        )?.expectedCheckoutDate ?? s.expectedCheckout;
      return {
        stayId: s.id,
        residentId: s.residentId,
        residentName: s.resident.profile?.fullName ?? '—',
        residentMobileLast4: s.resident.mobile.slice(-4),
        checkInDate: s.checkInDate,
        actualCheckout: s.actualCheckout,
        expectedCheckoutDate,
        stayStatus: s.status,
        allocation: s.allocations.length
          ? {
              startsAt: s.allocations[0].startsAt,
              endsAt: s.allocations[s.allocations.length - 1].endsAt,
            }
          : null,
      };
    });

    return {
      success: true as const,
      data: {
        bed,
        history: rows,
      },
      meta: pageMeta(total, query.page, query.limit),
    };
  }

  // =================================================================
  // Helpers
  // =================================================================

  private async requireResident(id: string) {
    const r = await this.prisma.db.resident.findFirst({ where: { id } });
    if (!r) throw new NotFoundException('Resident not found');
    return r;
  }

  private async calculateSettlement(
    stay: {
      id: string;
      invoices: Array<{
        id: string;
        status: InvoiceStatus;
        totalPaise: number;
        items: Array<{ id: string; amountPaise: number; kind: string }>;
      }>;
      deposits: Array<{
        id: string;
        amountPaise: number;
        heldPaise: number;
        refundedPaise: number;
      }>;
    } & { residentId?: string },
  ): Promise<{
    totalRentDuePaise: number;
    totalOtherChargesPaise: number;
    totalInvoicePaise: number;
    totalPaymentsPaise: number;
    depositAmountPaise: number;
    depositHeldPaise: number;
    depositRefundablePaise: number;
    depositRefundedPaise: number;
    outstandingAmountPaise: number;
    refundDueAmountPaise: number;
    netPayableByResidentPaise: number;
    netRefundableToResidentPaise: number;
    _debugInvoiceCount: number;
    _debugPaymentCount: number;
  }> {
    // Sum invoices (non-cancelled already filtered)
    const validInvoices = stay.invoices.filter((i) => i.status !== InvoiceStatus.CANCELLED);
    let totalRentDuePaise = 0;
    let totalOtherChargesPaise = 0;
    for (const inv of validInvoices) {
      for (const it of inv.items) {
        if (it.kind === 'RENT' || it.kind === 'RENT_PRORATA') {
          totalRentDuePaise += it.amountPaise;
        } else if (it.kind !== 'DEPOSIT') {
          totalOtherChargesPaise += it.amountPaise;
        }
      }
    }
    const totalInvoicePaise = validInvoices.reduce(
      (s, inv) =>
        s + (inv.status === InvoiceStatus.CANCELLED ? 0 : inv.totalPaise),
      0,
    );

    // Sum SUCCESS payments for these invoices
    const invoiceIds = validInvoices.map((i) => i.id);
    let totalPaymentsPaise = 0;
    let paymentCount = 0;
    if (invoiceIds.length > 0) {
      const payments = await this.prisma.raw.payment.findMany({
        where: {
          invoiceId: { in: invoiceIds },
          status: PaymentStatus.SUCCESS,
        },
        select: { amountPaise: true, status: true },
      });
      paymentCount = payments.length;
      totalPaymentsPaise = payments.reduce((s, p) => s + p.amountPaise, 0);
    }

    const dep = stay.deposits[0];
    const depositAmountPaise = dep?.amountPaise ?? 0;
    const depositHeldPaise = dep?.heldPaise ?? 0;
    const depositRefundedPaise = dep?.refundedPaise ?? 0;
    const depositRefundablePaise =
      depositAmountPaise - depositHeldPaise - depositRefundedPaise;

    const outstandingRaw = totalInvoicePaise - totalPaymentsPaise;
    const outstandingAmountPaise = Math.max(0, outstandingRaw);
    const refundDueAmountPaise = Math.max(0, -outstandingRaw); // overpayments
    const netPayableByResidentPaise = outstandingAmountPaise;
    const netRefundableToResidentPaise = refundDueAmountPaise + depositRefundablePaise;

    return {
      totalRentDuePaise,
      totalOtherChargesPaise,
      totalInvoicePaise,
      totalPaymentsPaise,
      depositAmountPaise,
      depositHeldPaise,
      depositRefundablePaise,
      depositRefundedPaise,
      outstandingAmountPaise,
      refundDueAmountPaise,
      netPayableByResidentPaise,
      netRefundableToResidentPaise,
      _debugInvoiceCount: validInvoices.length,
      _debugPaymentCount: paymentCount,
    };
  }
}

// Tiny adapter so calculateSettlement can be called with stay-data already loaded + prisma
function txForRead<S extends object>(stay: S, _prisma: PrismaService): S & {
  residentId?: string;
} {
  return stay as S & { residentId?: string };
}
