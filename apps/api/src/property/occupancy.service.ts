import { Injectable, NotFoundException } from '@nestjs/common';
import { BedStatus, CheckoutRequestStatus, Prisma, StayStatus } from '@apnaspace/database';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class OccupancyService {
  constructor(private readonly prisma: PrismaService) {}

  async summarize(filters: {
    propertyId?: string;
    buildingId?: string;
    floorId?: string;
    roomId?: string;
    status?: BedStatus | 'CHECKOUT_PENDING' | 'ALLOCATED';
  }) {
    if (filters.propertyId) {
      const p = await this.prisma.db.property.findFirst({ where: { id: filters.propertyId } });
      if (!p) throw new NotFoundException('Property not found');
    }
    if (filters.buildingId) {
      const b = await this.prisma.db.building.findFirst({ where: { id: filters.buildingId } });
      if (!b) throw new NotFoundException('Building not found');
    }
    if (filters.floorId) {
      const f = await this.prisma.db.floor.findFirst({ where: { id: filters.floorId } });
      if (!f) throw new NotFoundException('Floor not found');
    }
    if (filters.roomId) {
      const r = await this.prisma.db.room.findFirst({ where: { id: filters.roomId } });
      if (!r) throw new NotFoundException('Room not found');
    }

    const where: Prisma.BedWhereInput = {
      ...(filters.roomId ? { roomId: filters.roomId } : {}),
      room: {
        status: { not: 'INACTIVE' },
        ...(filters.floorId ? { floorId: filters.floorId } : {}),
        floor: {
          status: 'ACTIVE',
          ...(filters.buildingId ? { buildingId: filters.buildingId } : {}),
          building: {
            status: 'ACTIVE',
            ...(filters.propertyId ? { propertyId: filters.propertyId } : {}),
            property: { status: 'ACTIVE' },
          },
        },
      },
    };

    // Apply a logical status filter when status is CHECKOUT_PENDING or ALLOCATED.
    // They overlap with OCCUPIED, so we filter after fetching.
    const onlyCheckoutPending = filters.status === 'CHECKOUT_PENDING';
    const onlyAllocated = filters.status === 'ALLOCATED';
    const normalStatus =
      filters.status && !onlyCheckoutPending && !onlyAllocated
        ? (filters.status as BedStatus)
        : undefined;

    const whereWithBedStatus = normalStatus
      ? { ...where, status: normalStatus }
      : where;

    const groups = await this.prisma.db.bed.groupBy({
      by: ['status'],
      where: whereWithBedStatus,
      _count: { _all: true },
    });

    const counts: Record<string, number> = {
      AVAILABLE: 0,
      OCCUPIED: 0,
      RESERVED: 0,
      MAINTENANCE: 0,
      BLOCKED: 0,
      CHECKOUT_PENDING: 0,
      ALLOCATED: 0,
    };
    for (const g of groups) {
      counts[g.status] = g._count._all;
    }

    // ALLOCATED = beds with active allocation AND stay is in ONBOARDING / ready-for-checkin phase (not yet checked in)
    // CHECKOUT_PENDING = beds OCCUPIED where stay.status = CHECKOUT_REQUESTED OR checkoutRequest (status REQUESTED/APPROVED) open
    const occupiedOrAllocated: Array<{
      id: string;
      status: BedStatus;
      stays: Array<{
        id: string;
        status: StayStatus;
        checkoutRequests: Array<{ id: string; status: CheckoutRequestStatus }>;
      }>;
    }> = await this.prisma.db.bed.findMany({
      where: {
        ...where,
        status: { in: [BedStatus.OCCUPIED, BedStatus.RESERVED] },
      },
      select: {
        id: true,
        status: true,
        stays: {
          take: 1,
          orderBy: [{ createdAt: 'desc' }],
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
          select: {
            id: true,
            status: true,
            checkoutRequests: {
              where: {
                status: { in: [CheckoutRequestStatus.REQUESTED, CheckoutRequestStatus.APPROVED] },
              },
              take: 1,
              select: { id: true, status: true },
            },
          },
        },
      },
    });

    for (const b of occupiedOrAllocated) {
      const stay = b.stays[0];
      if (!stay) continue;
      if (
        stay.status === StayStatus.ONBOARDING &&
        b.status === BedStatus.OCCUPIED
      ) {
        counts.ALLOCATED += 1;
      }
      if (
        stay.status === StayStatus.CHECKOUT_REQUESTED ||
        stay.checkoutRequests.length > 0
      ) {
        counts.CHECKOUT_PENDING += 1;
      }
    }

    // If caller filters on logical status, constrain returned counts.
    if (onlyCheckoutPending) {
      counts.AVAILABLE = 0;
      counts.OCCUPIED = 0;
      counts.RESERVED = 0;
      counts.MAINTENANCE = 0;
      counts.BLOCKED = 0;
      counts.ALLOCATED = 0;
    } else if (onlyAllocated) {
      counts.AVAILABLE = 0;
      counts.OCCUPIED = 0;
      counts.RESERVED = 0;
      counts.MAINTENANCE = 0;
      counts.BLOCKED = 0;
      counts.CHECKOUT_PENDING = 0;
    }

    const totalRaw =
      counts.AVAILABLE +
      counts.OCCUPIED +
      counts.RESERVED +
      counts.MAINTENANCE +
      counts.BLOCKED;
    const occupied = counts.OCCUPIED;
    return {
      success: true,
      data: {
        totalBeds: totalRaw,
        occupied,
        available: counts.AVAILABLE,
        allocated: counts.ALLOCATED,
        checkoutPending: counts.CHECKOUT_PENDING,
        reserved: counts.RESERVED,
        maintenance: counts.MAINTENANCE,
        blocked: counts.BLOCKED,
        occupancyPercent: totalRaw ? Math.round((occupied / totalRaw) * 100) : 0,
        filters,
      },
    };
  }

  async roomOccupancy(roomId: string) {
    const room = await this.prisma.db.room.findFirst({
      where: { id: roomId },
      include: {
        beds: {
          include: {
            stays: {
              take: 1,
              orderBy: [{ createdAt: 'desc' }],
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
              select: {
                id: true,
                status: true,
                checkoutRequests: {
                  where: {
                    status: { in: [CheckoutRequestStatus.REQUESTED, CheckoutRequestStatus.APPROVED] },
                  },
                  take: 1,
                  select: { id: true, status: true },
                },
              },
            },
          },
        },
      },
    });
    if (!room) throw new NotFoundException('Room not found');
    const occupied = room.beds.filter((b) => b.status === BedStatus.OCCUPIED).length;
    const checkoutPending = room.beds.filter(
      (b) =>
        b.stays?.[0]?.status === StayStatus.CHECKOUT_REQUESTED ||
        (b.stays?.[0]?.checkoutRequests?.length ?? 0) > 0,
    ).length;
    const allocated = room.beds.filter(
      (b) => b.stays?.[0]?.status === StayStatus.ONBOARDING && b.status === BedStatus.OCCUPIED,
    ).length;
    return {
      success: true,
      data: {
        roomId: room.id,
        capacity: room.capacity,
        bedCount: room.beds.length,
        occupied,
        available: room.beds.filter((b) => b.status === BedStatus.AVAILABLE).length,
        allocated,
        checkoutPending,
        occupancyLabel: `${occupied} / ${room.beds.length || room.capacity}`,
      },
    };
  }
}

