import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  BedStatus,
  Prisma,
  RoomKind,
  RoomStatus,
  StructureStatus,
} from '@apnaspace/database';
import type {
  createBedSchema,
  createBuildingSchema,
  createFloorSchema,
  createPropertySchema,
  createRoomSchema,
  updateBedSchema,
  updateBuildingSchema,
  updateFloorSchema,
  updatePropertySchema,
  updateRoomSchema,
} from '@apnaspace/validation';
import type { z } from 'zod';
import { AuditService } from '../audit/audit.service';
import { pageMeta, skipTake } from '../common/pagination';
import { PrismaService } from '../prisma/prisma.service';
import { TenantContext } from '../tenant/tenant-context';

type CreateProperty = z.infer<typeof createPropertySchema>;
type UpdateProperty = z.infer<typeof updatePropertySchema>;
type CreateBuilding = z.infer<typeof createBuildingSchema>;
import { EntitlementsService } from '../subscriptions/entitlements.service';
import { PlatformCitiesService } from '../cities/platform-cities.service';

type UpdateBuilding = z.infer<typeof updateBuildingSchema>;
type CreateFloor = z.infer<typeof createFloorSchema>;
type UpdateFloor = z.infer<typeof updateFloorSchema>;
type CreateRoom = z.infer<typeof createRoomSchema>;
type UpdateRoom = z.infer<typeof updateRoomSchema>;
type CreateBed = z.infer<typeof createBedSchema>;
type UpdateBed = z.infer<typeof updateBedSchema>;

@Injectable()
export class PropertyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly entitlements: EntitlementsService,
    private readonly platformCities: PlatformCitiesService,
  ) {}

  private uniqueConflict(err: unknown, message: string): never {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new ConflictException(message);
    }
    throw err;
  }

  async listProperties(query: { page: number; limit: number; search?: string; status?: string }) {
    const where: Prisma.PropertyWhereInput = {
      ...(query.status ? { status: query.status as StructureStatus } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { displayName: { contains: query.search, mode: 'insensitive' } },
              { city: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const [total, items] = await Promise.all([
      this.prisma.db.property.count({ where }),
      this.prisma.db.property.findMany({
        where,
        ...skipTake(query.page, query.limit),
        orderBy: { createdAt: 'desc' },
        include: {
          _count: { select: { buildings: true } },
          buildings: {
            select: {
              floors: {
                select: {
                  rooms: {
                    select: {
                      _count: { select: { beds: true } },
                      beds: { select: { status: true } },
                    },
                  },
                },
              },
            },
          },
        },
      }),
    ]);

    const data = items.map((p) => {
      const beds = p.buildings.flatMap((b) => b.floors.flatMap((f) => f.rooms.flatMap((r) => r.beds)));
      const rooms = p.buildings.flatMap((b) => b.floors.flatMap((f) => f.rooms));
      const occupied = beds.filter((b) => b.status === BedStatus.OCCUPIED).length;
      return {
        id: p.id,
        name: p.name,
        displayName: p.displayName,
        slug: p.slug,
        city: p.city,
        status: p.status,
        buildingCount: p._count.buildings,
        roomCount: rooms.length,
        bedCount: beds.length,
        occupiedBedCount: occupied,
        occupancyPercent: beds.length ? Math.round((occupied / beds.length) * 100) : 0,
        createdAt: p.createdAt,
      };
    });

    return { success: true, data, meta: pageMeta(total, query.page, query.limit) };
  }

  async getProperty(id: string) {
    const property = await this.prisma.db.property.findFirst({
      where: { id },
      include: {
        buildings: {
          orderBy: { name: 'asc' },
          include: {
            floors: {
              orderBy: [{ displayOrder: 'asc' }, { number: 'asc' }],
              include: {
                rooms: {
                  orderBy: { number: 'asc' },
                  include: { beds: { orderBy: { label: 'asc' } } },
                },
              },
            },
          },
        },
      },
    });
    if (!property) throw new NotFoundException('Property not found');
    return { success: true, data: property };
  }

  async createProperty(input: CreateProperty) {
    const tenantId = TenantContext.requireTenantId();
    await this.entitlements.assertLimit(tenantId, 'MAX_PROPERTIES');
    const city =
      input.city != null && input.city !== ''
        ? await this.platformCities.requireCanonicalCityName(input.city)
        : input.city;
    try {
      const property = await this.prisma.db.property.create({
        data: {
          tenantId,
          name: input.name,
          displayName: input.displayName ?? input.name,
          slug: input.slug,
          address: input.address,
          city,
          state: input.state,
          pincode: input.pincode,
          latitude: input.latitude,
          longitude: input.longitude,
          description: input.description,
          contactPhone: input.contactPhone,
          contactEmail: input.contactEmail,
        },
      });
      await this.audit.log({
        action: 'PROPERTY_CREATED',
        entityType: 'property',
        entityId: property.id,
        metadata: { slug: property.slug },
      });
      return { success: true, data: property };
    } catch (err) {
      this.uniqueConflict(err, 'Property slug already exists for this tenant');
    }
  }

  async updateProperty(id: string, input: UpdateProperty) {
    const existing = await this.prisma.db.property.findFirst({ where: { id } });
    if (!existing) throw new NotFoundException('Property not found');
    const city =
      input.city !== undefined
        ? await this.platformCities.optionalCanonicalCity(input.city)
        : undefined;
    const property = await this.prisma.db.property.update({
      where: { id },
      data: {
        name: input.name,
        displayName: input.displayName,
        address: input.address,
        ...(city !== undefined ? { city } : {}),
        state: input.state,
        pincode: input.pincode,
        latitude: input.latitude,
        longitude: input.longitude,
        description: input.description,
        contactPhone: input.contactPhone,
        contactEmail: input.contactEmail,
        status: input.status as StructureStatus | undefined,
      },
    });
    await this.audit.log({
      action: 'PROPERTY_UPDATED',
      entityType: 'property',
      entityId: id,
      metadata: input as Prisma.InputJsonValue,
    });
    return { success: true, data: property };
  }

  async deactivateProperty(id: string) {
    const existing = await this.prisma.db.property.findFirst({ where: { id } });
    if (!existing) throw new NotFoundException('Property not found');
    const property = await this.prisma.db.property.update({
      where: { id },
      data: { status: StructureStatus.INACTIVE },
    });
    await this.audit.log({
      action: 'PROPERTY_DEACTIVATED',
      entityType: 'property',
      entityId: id,
    });
    return { success: true, data: property };
  }

  async listBuildings(propertyId: string) {
    await this.requireProperty(propertyId);
    const buildings = await this.prisma.db.building.findMany({
      where: { propertyId },
      orderBy: { name: 'asc' },
      include: { _count: { select: { floors: true } } },
    });
    return { success: true, data: buildings };
  }

  async createBuilding(propertyId: string, input: CreateBuilding) {
    await this.requireProperty(propertyId);
    const tenantId = TenantContext.requireTenantId();
    try {
      const building = await this.prisma.db.building.create({
        data: {
          tenantId,
          propertyId,
          name: input.name,
          code: input.code,
          numberOfFloors: input.numberOfFloors,
        },
      });
      await this.audit.log({
        action: 'BUILDING_CREATED',
        entityType: 'building',
        entityId: building.id,
        metadata: { propertyId, code: building.code },
      });
      return { success: true, data: building };
    } catch (err) {
      this.uniqueConflict(err, 'Building code already exists for this property');
    }
  }

  async getBuilding(id: string) {
    const building = await this.prisma.db.building.findFirst({
      where: { id },
      include: {
        floors: {
          orderBy: [{ displayOrder: 'asc' }, { number: 'asc' }],
          include: {
            rooms: { include: { beds: true } },
          },
        },
      },
    });
    if (!building) throw new NotFoundException('Building not found');
    return { success: true, data: building };
  }

  async updateBuilding(id: string, input: UpdateBuilding) {
    await this.requireBuilding(id);
    try {
      const building = await this.prisma.db.building.update({
        where: { id },
        data: {
          name: input.name,
          code: input.code,
          numberOfFloors: input.numberOfFloors,
          status: input.status as StructureStatus | undefined,
        },
      });
      await this.audit.log({
        action: 'BUILDING_UPDATED',
        entityType: 'building',
        entityId: id,
        metadata: input as Prisma.InputJsonValue,
      });
      return { success: true, data: building };
    } catch (err) {
      this.uniqueConflict(err, 'Building code already exists for this property');
    }
  }

  async deactivateBuilding(id: string) {
    await this.requireBuilding(id);
    const building = await this.prisma.db.building.update({
      where: { id },
      data: { status: StructureStatus.INACTIVE },
    });
    await this.audit.log({
      action: 'BUILDING_DEACTIVATED',
      entityType: 'building',
      entityId: id,
    });
    return { success: true, data: building };
  }

  async listFloors(buildingId: string) {
    await this.requireBuilding(buildingId);
    const floors = await this.prisma.db.floor.findMany({
      where: { buildingId },
      orderBy: [{ displayOrder: 'asc' }, { number: 'asc' }],
      include: { _count: { select: { rooms: true } } },
    });
    return { success: true, data: floors };
  }

  async createFloor(buildingId: string, input: CreateFloor) {
    await this.requireBuilding(buildingId);
    const tenantId = TenantContext.requireTenantId();
    try {
      const floor = await this.prisma.db.floor.create({
        data: {
          tenantId,
          buildingId,
          name: input.name,
          number: input.number,
          displayOrder: input.displayOrder ?? input.number,
        },
      });
      await this.audit.log({
        action: 'FLOOR_CREATED',
        entityType: 'floor',
        entityId: floor.id,
        metadata: { buildingId, number: floor.number },
      });
      return { success: true, data: floor };
    } catch (err) {
      this.uniqueConflict(err, 'Floor number already exists for this building');
    }
  }

  async getFloor(id: string) {
    const floor = await this.prisma.db.floor.findFirst({
      where: { id },
      include: {
        rooms: {
          orderBy: { number: 'asc' },
          include: { beds: { orderBy: { label: 'asc' } } },
        },
      },
    });
    if (!floor) throw new NotFoundException('Floor not found');
    return { success: true, data: floor };
  }

  async updateFloor(id: string, input: UpdateFloor) {
    await this.requireFloor(id);
    try {
      const floor = await this.prisma.db.floor.update({
        where: { id },
        data: {
          name: input.name,
          number: input.number,
          displayOrder: input.displayOrder,
          status: input.status as StructureStatus | undefined,
        },
      });
      await this.audit.log({
        action: 'FLOOR_UPDATED',
        entityType: 'floor',
        entityId: id,
        metadata: input as Prisma.InputJsonValue,
      });
      return { success: true, data: floor };
    } catch (err) {
      this.uniqueConflict(err, 'Floor number already exists for this building');
    }
  }

  async deactivateFloor(id: string) {
    await this.requireFloor(id);
    const floor = await this.prisma.db.floor.update({
      where: { id },
      data: { status: StructureStatus.INACTIVE },
    });
    await this.audit.log({
      action: 'FLOOR_DEACTIVATED',
      entityType: 'floor',
      entityId: id,
    });
    return { success: true, data: floor };
  }

  async listRooms(
    floorId: string,
    query: { page: number; limit: number; search?: string; status?: string },
  ) {
    await this.requireFloor(floorId);
    const where: Prisma.RoomWhereInput = {
      floorId,
      ...(query.status ? { status: query.status as RoomStatus } : {}),
      ...(query.search ? { number: { contains: query.search, mode: 'insensitive' } } : {}),
    };
    const [total, rooms] = await Promise.all([
      this.prisma.db.room.count({ where }),
      this.prisma.db.room.findMany({
        where,
        ...skipTake(query.page, query.limit),
        orderBy: { number: 'asc' },
        include: { beds: { orderBy: { label: 'asc' } } },
      }),
    ]);
    return {
      success: true,
      data: rooms.map((room) => ({
        ...room,
        occupiedBeds: room.beds.filter((b) => b.status === BedStatus.OCCUPIED).length,
        availableBeds: room.beds.filter((b) => b.status === BedStatus.AVAILABLE).length,
      })),
      meta: pageMeta(total, query.page, query.limit),
    };
  }

  async createRoom(floorId: string, input: CreateRoom) {
    await this.requireFloor(floorId);
    const tenantId = TenantContext.requireTenantId();
    try {
      const room = await this.prisma.db.room.create({
        data: {
          tenantId,
          floorId,
          number: input.number,
          roomKind: input.roomKind as RoomKind,
          capacity: input.capacity,
          monthlyRentPaise: input.monthlyRentPaise,
          securityDepositPaise: input.securityDepositPaise,
          description: input.description,
        },
      });
      await this.audit.log({
        action: 'ROOM_CREATED',
        entityType: 'room',
        entityId: room.id,
        metadata: { floorId, number: room.number },
      });
      return { success: true, data: room };
    } catch (err) {
      this.uniqueConflict(err, 'Room number already exists on this floor');
    }
  }

  async queryRooms(filters: {
    page: number;
    limit: number;
    propertyId?: string;
    buildingId?: string;
    floorId?: string;
    status?: RoomStatus;
    search?: string;
  }) {
    const where: Prisma.RoomWhereInput = {
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.floorId ? { floorId: filters.floorId } : {}),
      ...(filters.search
        ? {
            OR: [
              { number: { contains: filters.search, mode: 'insensitive' } },
              { description: { contains: filters.search, mode: 'insensitive' } },
            ],
          }
        : {}),
      floor: {
        ...(filters.buildingId ? { buildingId: filters.buildingId } : {}),
        building: {
          ...(filters.propertyId ? { propertyId: filters.propertyId } : {}),
        },
      },
    };

    const [total, rooms] = await Promise.all([
      this.prisma.db.room.count({ where }),
      this.prisma.db.room.findMany({
        where,
        ...skipTake(filters.page, filters.limit),
        orderBy: [{ floor: { number: 'asc' } }, { number: 'asc' }],
        include: {
          beds: {
            orderBy: { label: 'asc' },
            include: {
              allocations: {
                where: { endsAt: null },
                include: {
                  stay: {
                    include: {
                      resident: {
                        include: { profile: true, user: true },
                      },
                    },
                  },
                },
              },
            },
          },
          floor: {
            include: {
              building: {
                include: {
                  property: true,
                },
              },
            },
          },
        },
      }),
    ]);

    return {
      success: true,
      data: rooms.map((room) => ({
        ...room,
        occupiedBeds: room.beds.filter((b) => b.status === BedStatus.OCCUPIED).length,
        availableBeds: room.beds.filter((b) => b.status === BedStatus.AVAILABLE).length,
      })),
      meta: pageMeta(total, filters.page, filters.limit),
    };
  }

  async getRoom(id: string) {
    const room = await this.prisma.db.room.findFirst({
      where: { id },
      include: {
        beds: {
          orderBy: { label: 'asc' },
          include: {
            allocations: {
              where: { endsAt: null },
              include: {
                stay: {
                  include: {
                    resident: {
                      include: { profile: true, user: true },
                    },
                  },
                },
              },
            },
          },
        },
        floor: { include: { building: { include: { property: true } } } },
      },
    });
    if (!room) throw new NotFoundException('Room not found');
    return {
      success: true,
      data: {
        ...room,
        occupiedBeds: room.beds.filter((b) => b.status === BedStatus.OCCUPIED).length,
        availableBeds: room.beds.filter((b) => b.status === BedStatus.AVAILABLE).length,
      },
    };
  }

  async updateRoom(id: string, input: UpdateRoom) {
    const existing = await this.requireRoom(id);
    if (input.capacity !== undefined) {
      const bedCount = await this.prisma.db.bed.count({ where: { roomId: id } });
      if (input.capacity < bedCount) {
        throw new BadRequestException(
          `Capacity (${input.capacity}) cannot be less than existing beds (${bedCount})`,
        );
      }
    }
    try {
      const room = await this.prisma.db.room.update({
        where: { id },
        data: {
          number: input.number,
          roomKind: input.roomKind as RoomKind | undefined,
          capacity: input.capacity,
          monthlyRentPaise: input.monthlyRentPaise,
          securityDepositPaise: input.securityDepositPaise,
          description: input.description,
          status: input.status as RoomStatus | undefined,
        },
      });
      await this.audit.log({
        action: 'ROOM_UPDATED',
        entityType: 'room',
        entityId: id,
        metadata: input as Prisma.InputJsonValue,
      });
      return { success: true, data: room };
    } catch (err) {
      void existing;
      this.uniqueConflict(err, 'Room number already exists on this floor');
    }
  }

  async deactivateRoom(id: string) {
    await this.requireRoom(id);
    const occupied = await this.prisma.db.bed.count({
      where: { roomId: id, status: BedStatus.OCCUPIED },
    });
    if (occupied > 0) {
      throw new BadRequestException('Cannot deactivate a room with occupied beds');
    }
    const room = await this.prisma.db.room.update({
      where: { id },
      data: { status: RoomStatus.INACTIVE },
    });
    await this.audit.log({
      action: 'ROOM_DEACTIVATED',
      entityType: 'room',
      entityId: id,
    });
    return { success: true, data: room };
  }

  async deleteOrArchiveRoom(id: string) {
    const room = await this.requireRoom(id);
    const occupied = await this.prisma.db.bed.count({
      where: { roomId: id, status: BedStatus.OCCUPIED },
    });
    if (occupied > 0) {
      throw new BadRequestException('Cannot delete or archive a room with occupied beds');
    }

    const beds = await this.prisma.db.bed.findMany({
      where: { roomId: id },
      select: { id: true },
    });
    const bedIds = beds.map((b) => b.id);

    const [allocationCount, stayCount] = await Promise.all([
      bedIds.length > 0
        ? this.prisma.db.allocation.count({ where: { bedId: { in: bedIds } } })
        : 0,
      bedIds.length > 0
        ? this.prisma.db.stay.count({ where: { bedId: { in: bedIds } } })
        : 0,
    ]);

    if (allocationCount > 0 || stayCount > 0) {
      // Historical data exists: Safely archive room and block beds instead of deleting
      const [updatedRoom] = await this.prisma.db.$transaction([
        this.prisma.db.room.update({
          where: { id },
          data: { status: RoomStatus.INACTIVE },
        }),
        this.prisma.db.bed.updateMany({
          where: { roomId: id },
          data: { status: BedStatus.BLOCKED },
        }),
      ]);

      await this.audit.log({
        action: 'ROOM_DEACTIVATED',
        entityType: 'room',
        entityId: id,
        metadata: {
          reason: 'Safe archive due to historical allocations/stays',
          allocationCount,
          stayCount,
        },
      });

      return {
        success: true,
        archived: true,
        message: 'Room archived because historical allocations or stays exist',
        data: updatedRoom,
      };
    }

    // Clean room with no historical ties: safely delete beds and room
    await this.prisma.db.$transaction([
      this.prisma.db.bed.deleteMany({ where: { roomId: id } }),
      this.prisma.db.room.delete({ where: { id } }),
    ]);

    await this.audit.log({
      action: 'ROOM_DELETED',
      entityType: 'room',
      entityId: id,
      metadata: { number: room.number },
    });

    return {
      success: true,
      archived: false,
      message: 'Room and its unallocated beds were permanently deleted',
    };
  }

  async listBeds(roomId: string) {
    await this.requireRoom(roomId);
    const beds = await this.prisma.db.bed.findMany({
      where: { roomId },
      orderBy: { label: 'asc' },
    });
    return { success: true, data: beds };
  }

  async createBed(roomId: string, input: CreateBed) {
    const room = await this.requireRoom(roomId);
    await this.entitlements.assertLimit(room.tenantId, 'MAX_BEDS');
    if (room.status !== RoomStatus.ACTIVE) {
      throw new BadRequestException('Cannot add beds to an inactive/maintenance room');
    }
    if (input.status === BedStatus.OCCUPIED) {
      throw new BadRequestException('New beds cannot start as OCCUPIED; use allocation later');
    }
    const duplicate = await this.prisma.db.bed.findFirst({
      where: { roomId, label: input.label },
    });
    if (duplicate) {
      throw new ConflictException('Bed label already exists in this room');
    }
    const bedCount = await this.prisma.db.bed.count({ where: { roomId } });
    if (bedCount >= room.capacity) {
      throw new BadRequestException('Room capacity exceeded');
    }
    try {
      const bed = await this.prisma.db.bed.create({
        data: {
          tenantId: TenantContext.requireTenantId(),
          roomId,
          label: input.label,
          bedNumber: input.bedNumber ?? input.label,
          status: (input.status as BedStatus) ?? BedStatus.AVAILABLE,
        },
      });
      await this.audit.log({
        action: 'BED_CREATED',
        entityType: 'bed',
        entityId: bed.id,
        metadata: { roomId, label: bed.label },
      });
      return { success: true, data: bed };
    } catch (err) {
      this.uniqueConflict(err, 'Bed label already exists in this room');
    }
  }

  async getBed(id: string) {
    const bed = await this.prisma.db.bed.findFirst({
      where: { id },
      include: {
        room: {
          include: { floor: { include: { building: { include: { property: true } } } } },
        },
      },
    });
    if (!bed) throw new NotFoundException('Bed not found');
    return { success: true, data: bed };
  }

  async updateBed(id: string, input: UpdateBed) {
    const existing = await this.prisma.db.bed.findFirst({ where: { id } });
    if (!existing) throw new NotFoundException('Bed not found');
    if (input.status === BedStatus.OCCUPIED && existing.status !== BedStatus.OCCUPIED) {
      throw new BadRequestException('Marking OCCUPIED requires the bed allocation workflow');
    }
    try {
      const bed = await this.prisma.db.bed.update({
        where: { id },
        data: {
          label: input.label,
          bedNumber: input.bedNumber,
          status: input.status as BedStatus | undefined,
        },
      });
      await this.audit.log({
        action: input.status && input.status !== existing.status ? 'BED_STATUS_CHANGED' : 'BED_UPDATED',
        entityType: 'bed',
        entityId: id,
        metadata: { from: existing.status, to: bed.status, ...input } as Prisma.InputJsonValue,
      });
      return { success: true, data: bed };
    } catch (err) {
      this.uniqueConflict(err, 'Bed label already exists in this room');
    }
  }

  async deactivateBed(id: string) {
    const existing = await this.prisma.db.bed.findFirst({ where: { id } });
    if (!existing) throw new NotFoundException('Bed not found');
    if (existing.status === BedStatus.OCCUPIED) {
      throw new BadRequestException('Cannot deactivate an occupied bed');
    }
    const bed = await this.prisma.db.bed.update({
      where: { id },
      data: { status: BedStatus.BLOCKED },
    });
    await this.audit.log({
      action: 'BED_DEACTIVATED',
      entityType: 'bed',
      entityId: id,
    });
    return { success: true, data: bed };
  }

  async queryBeds(filters: {
    page: number;
    limit: number;
    propertyId?: string;
    buildingId?: string;
    floorId?: string;
    roomId?: string;
    status?: BedStatus;
    search?: string;
  }) {
    const where: Prisma.BedWhereInput = {
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.roomId ? { roomId: filters.roomId } : {}),
      ...(filters.search ? { OR: [{ label: { contains: filters.search, mode: 'insensitive' } }, { bedNumber: { contains: filters.search, mode: 'insensitive' } }] } : {}),
      room: {
        ...(filters.floorId ? { floorId: filters.floorId } : {}),
        floor: {
          ...(filters.buildingId ? { buildingId: filters.buildingId } : {}),
          building: {
            ...(filters.propertyId ? { propertyId: filters.propertyId } : {}),
          },
        },
      },
    };
    const [total, beds] = await Promise.all([
      this.prisma.db.bed.count({ where }),
      this.prisma.db.bed.findMany({
        where,
        ...skipTake(filters.page, filters.limit),
        orderBy: [{ roomId: 'asc' }, { label: 'asc' }],
        include: {
          room: {
            select: {
              id: true,
              number: true,
              floor: {
                select: {
                  id: true,
                  name: true,
                  number: true,
                  building: {
                    select: {
                      id: true,
                      name: true,
                      property: { select: { id: true, name: true } },
                    },
                  },
                },
              },
            },
          },
        },
      }),
    ]);
    return { success: true, data: beds, meta: pageMeta(total, filters.page, filters.limit) };
  }

  private async requireProperty(id: string) {
    const property = await this.prisma.db.property.findFirst({ where: { id } });
    if (!property) throw new NotFoundException('Property not found');
    return property;
  }

  private async requireBuilding(id: string) {
    const building = await this.prisma.db.building.findFirst({ where: { id } });
    if (!building) throw new NotFoundException('Building not found');
    return building;
  }

  private async requireFloor(id: string) {
    const floor = await this.prisma.db.floor.findFirst({ where: { id } });
    if (!floor) throw new NotFoundException('Floor not found');
    return floor;
  }

  private async requireRoom(id: string) {
    const room = await this.prisma.db.room.findFirst({ where: { id } });
    if (!room) throw new NotFoundException('Room not found');
    return room;
  }
}
