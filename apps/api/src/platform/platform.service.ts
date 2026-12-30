import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import * as argon2 from 'argon2';
import { BedStatus, RoleCode, StructureStatus } from '@apnaspace/database';
import { getEnv } from '@apnaspace/config';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import {
  CreateTenantInput,
  TenantListQuery,
  UpdateTenantInput,
} from '@apnaspace/validation';
import { SubscriptionsService } from '../subscriptions/subscriptions.service';

@Injectable()
export class PlatformService {
  private readonly logger = new Logger(PlatformService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly subscriptions: SubscriptionsService,
  ) {}

  /**
   * 10 Top-level KPI Metrics for Super Admin Dashboard
   */
  async getDashboardMetrics() {
    const [
      totalPgs,
      activePgs,
      suspendedPgs,
      totalProperties,
      totalBeds,
      occupiedBeds,
      totalResidents,
      recentActivity,
      revenueMetrics,
      pendingOwnerInvoices,
    ] = await Promise.all([
      this.prisma.raw.tenant.count(),
      this.prisma.raw.tenant.count({ where: { status: 'ACTIVE' } }),
      this.prisma.raw.tenant.count({ where: { status: 'SUSPENDED' } }),
      this.prisma.raw.property.count(),
      this.prisma.raw.bed.count(),
      this.prisma.raw.bed.count({ where: { status: BedStatus.OCCUPIED } }),
      this.prisma.raw.resident.count({
        where: { lifecycleStatus: { in: ['ACTIVE', 'CHECKED_IN'] } },
      }),
      this.prisma.raw.auditLog.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, email: true, mobile: true } },
          tenant: { select: { id: true, name: true, slug: true } },
        },
      }),
      this.subscriptions.getRevenueMetrics(),
      this.subscriptions.getPendingOwnerPayments(),
    ]);

    const occupancyRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;
    const totalRooms = await this.prisma.raw.room.count();

    const [paidSubAgg, pendingInvAgg] = await Promise.all([
      (this.prisma.raw as any).subscriptionPayment.aggregate({
        where: { status: 'SUCCESS' },
        _sum: { amountPaise: true },
      }),
      (this.prisma.raw as any).subscriptionInvoice.aggregate({
        where: { status: { in: ['ISSUED', 'OVERDUE'] } },
        _sum: { balancePaise: true },
      }),
    ]);

    const kpis = {
      totalTenants: totalPgs,
      activeTenants: activePgs,
      suspendedTenants: suspendedPgs,
      totalProperties,
      totalRooms,
      totalBeds,
      occupiedBeds,
      availableBeds: Math.max(0, totalBeds - occupiedBeds),
      occupancyRate,
      platformRevenue: {
        configured: (process.env.PAYMENT_PROVIDER ?? 'stub').toLowerCase() !== 'stub',
        totalRevenuePaise: paidSubAgg?._sum?.amountPaise ?? 0,
        pendingOwnerDuesPaise: pendingInvAgg?._sum?.balancePaise ?? 0,
      },
    };

    return {
      kpis,
      totalPgs,
      activePgs,
      suspendedPgs,
      totalProperties,
      totalRooms,
      totalBeds,
      occupiedBeds,
      availableBeds: Math.max(0, totalBeds - occupiedBeds),
      occupancyRate,
      totalResidents,
      monthlyPlatformRevenue: {
        amountPaise: revenueMetrics.mrrPaise,
        totalRevenuePaise: revenueMetrics.totalRevenuePaise,
        currency: 'INR',
        configured: true,
        mrrPaise: revenueMetrics.mrrPaise,
        arrPaise: revenueMetrics.arrPaise,
      },
      pendingOwnerPayments: {
        amountPaise: revenueMetrics.pendingOwnerDuesPaise,
        currency: 'INR',
        count: pendingOwnerInvoices.length,
        configured: true,
      },
      commercialMetrics: {
        mrrPaise: revenueMetrics.mrrPaise,
        arrPaise: revenueMetrics.arrPaise,
        ...revenueMetrics.subscriptionCounts,
      },
      recentActivity: recentActivity.map((a) => ({
        id: a.id,
        action: a.action,
        entityType: a.entityType,
        entityId: a.entityId,
        actor: a.user?.email || a.user?.mobile || 'System',
        tenant: a.tenant ? { name: a.tenant.name, slug: a.tenant.slug } : null,
        metadata: a.metadata,
        timestamp: a.createdAt,
      })),
    };
  }

  /**
   * PG-wise Bed Analytics Breakdown
   */
  async getBedAnalytics(query: { page?: number; limit?: number; search?: string }) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where = query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: 'insensitive' as const } },
            { slug: { contains: query.search, mode: 'insensitive' as const } },
          ],
        }
      : {};

    const [tenants, total] = await Promise.all([
      this.prisma.raw.tenant.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: 'asc' },
        select: {
          id: true,
          name: true,
          slug: true,
          status: true,
          properties: {
            select: {
              id: true,
              name: true,
              buildings: {
                select: {
                  floors: {
                    select: {
                      rooms: {
                        select: {
                          beds: {
                            select: { status: true },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      }),
      this.prisma.raw.tenant.count({ where }),
    ]);

    const items = tenants.map((t) => {
      let totalBeds = 0;
      let occupied = 0;
      let available = 0;
      let maintenance = 0;
      let blocked = 0;

      for (const prop of t.properties) {
        for (const bld of prop.buildings) {
          for (const fl of bld.floors) {
            for (const rm of fl.rooms) {
              for (const bd of rm.beds) {
                totalBeds++;
                if (bd.status === BedStatus.OCCUPIED) occupied++;
                else if (bd.status === BedStatus.AVAILABLE) available++;
                else if (bd.status === BedStatus.MAINTENANCE) maintenance++;
                else if (bd.status === BedStatus.BLOCKED) blocked++;
              }
            }
          }
        }
      }

      const occupancyRate = totalBeds > 0 ? Math.round((occupied / totalBeds) * 100) : 0;

      return {
        tenantId: t.id,
        name: t.name,
        slug: t.slug,
        status: t.status,
        propertiesCount: t.properties.length,
        totalBeds,
        occupied,
        available,
        maintenance,
        blocked,
        occupancyRate,
      };
    });

    const totalBeds = items.reduce((acc, i) => acc + i.totalBeds, 0);
    const totalOccupied = items.reduce((acc, i) => acc + i.occupied, 0);
    const overallOccupancyRate = totalBeds > 0 ? Math.round((totalOccupied / totalBeds) * 100) : 0;
    const summary = { totalBeds, totalOccupied, overallOccupancyRate };

    return { summary, pgBreakdown: items, items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  /**
   * Drill-Down: Full Hierarchy for a specific PG (Tenant -> Properties -> Buildings -> Floors -> Rooms -> Beds)
   */
  async getTenantHierarchy(tenantId: string) {
    const tenant = await this.prisma.raw.tenant.findUnique({
      where: { id: tenantId },
      include: {
        properties: {
          include: {
            buildings: {
              include: {
                floors: {
                  include: {
                    rooms: {
                      include: {
                        beds: {
                          include: {
                            stays: {
                              where: { status: { in: ['CHECKED_IN', 'ACTIVE', 'CHECKOUT_REQUESTED'] } },
                              include: { resident: { include: { user: { select: { mobile: true, email: true } }, profile: { select: { fullName: true } } } } },
                              take: 1,
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        publicProfile: true,
        branding: true,
        settings: true,
        memberships: {
          where: { role: RoleCode.PG_OWNER },
          include: { user: { select: { id: true, email: true, mobile: true } } },
          take: 1,
        },
      },
    });

    if (!tenant) {
      throw new NotFoundException(`Tenant with ID ${tenantId} not found`);
    }

    const owner = tenant.memberships[0]?.user ?? null;

    return {
      id: tenant.id,
      name: tenant.name,
      slug: tenant.slug,
      status: tenant.status,
      owner,
      branding: tenant.branding,
      settings: tenant.settings,
      publicProfile: tenant.publicProfile,
      properties: tenant.properties,
    };
  }

  /**
   * List tenants with pagination and filters for Super Admin
   */
  async listTenants(query: TenantListQuery) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: any = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.city
        ? { publicProfile: { city: { contains: query.city, mode: 'insensitive' } } }
        : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { slug: { contains: query.search, mode: 'insensitive' } },
              { publicProfile: { city: { contains: query.search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const [tenants, total] = await Promise.all([
      this.prisma.raw.tenant.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: query.sortOrder ?? 'desc' },
        include: {
          publicProfile: {
            select: {
              city: true,
              locality: true,
              visibility: true,
              startingPricePaise: true,
              customUrl: true,
            },
          },
          memberships: {
            where: { role: RoleCode.PG_OWNER },
            include: { user: { select: { id: true, email: true, mobile: true } } },
            take: 1,
          },
          _count: {
            select: {
              properties: true,
              beds: true,
              residents: true,
            },
          },
        },
      }),
      this.prisma.raw.tenant.count({ where }),
    ]);

    const items = tenants.map((t) => ({
      id: t.id,
      name: t.name,
      slug: t.slug,
      status: t.status,
      createdAt: t.createdAt,
      city: t.publicProfile?.city || 'N/A',
      locality: t.publicProfile?.locality || null,
      visibility: t.publicProfile?.visibility || 'UNLISTED',
      customUrl: t.publicProfile?.customUrl || null,
      startingPricePaise: t.publicProfile?.startingPricePaise || null,
      owner: t.memberships[0]?.user ?? null,
      counts: {
        properties: t._count.properties,
        beds: t._count.beds,
        residents: t._count.residents,
      },
    }));

    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  /**
   * Get single tenant detail for Super Admin
   */
  async getTenant(id: string) {
    const tenant = await this.prisma.raw.tenant.findUnique({
      where: { id },
      include: {
        publicProfile: true,
        branding: true,
        settings: true,
        domains: true,
        memberships: {
          include: { user: { select: { id: true, email: true, mobile: true } } },
        },
        _count: {
          select: {
            properties: true,
            beds: true,
            residents: true,
            invoices: true,
            payments: true,
          },
        },
      },
    });

    if (!tenant) {
      throw new NotFoundException(`Tenant with ID ${id} not found`);
    }

    const recentAudit = await this.prisma.raw.auditLog.findMany({
      where: { tenantId: id },
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { id: true, email: true, mobile: true } } },
    });

    return {
      ...tenant,
      recentAudit: recentAudit.map((a) => ({
        id: a.id,
        action: a.action,
        entityType: a.entityType,
        entityId: a.entityId,
        actor: a.user?.email || a.user?.mobile || 'System',
        metadata: a.metadata,
        timestamp: a.createdAt,
      })),
    };
  }

  /**
   * Provision a new Tenant / PG with Owner onboarding
   */
  async createTenant(input: CreateTenantInput, creatorId?: string) {
    // 1. Check slug uniqueness
    const existingSlug = await this.prisma.raw.tenant.findUnique({
      where: { slug: input.slug },
    });
    if (existingSlug) {
      throw new ConflictException(`Tenant slug '${input.slug}' is already taken`);
    }

    const passwordHash = await argon2.hash(input.owner.password || 'Password123!');

    // 2. Transactional creation of Tenant, Owner, Membership, Branding, Settings, PublicProfile
    const result = await this.prisma.raw.$transaction(async (tx) => {
      // Upsert owner user
      let ownerUser = await tx.user.findFirst({
        where: {
          OR: [{ email: input.owner.email }, { mobile: input.owner.mobile }],
        },
      });

      if (!ownerUser) {
        ownerUser = await tx.user.create({
          data: {
            mobile: input.owner.mobile,
            email: input.owner.email,
            passwordHash,
            status: 'ACTIVE',
          },
        });
      }

      // Create Tenant
      const tenant = await tx.tenant.create({
        data: {
          name: input.name,
          slug: input.slug,
          status: input.status ?? 'ACTIVE',
        },
      });

      // Create TenantMembership for PG_OWNER
      await tx.tenantMembership.create({
        data: {
          tenantId: tenant.id,
          userId: ownerUser.id,
          role: RoleCode.PG_OWNER,
        },
      });

      // Ensure UserRole exists for owner
      const ownerRole = await tx.role.findUnique({ where: { code: RoleCode.PG_OWNER } });
      if (ownerRole) {
        await tx.userRole.create({
          data: {
            userId: ownerUser.id,
            roleId: ownerRole.id,
            tenantId: tenant.id,
          },
        });
      }

      // Create default tenant domains for hostname resolution
      const env = getEnv();
      await tx.tenantDomain.createMany({
        data: [
          {
            tenantId: tenant.id,
            domain: `${input.slug}.${env.TENANT_LOCAL_DOMAIN}`,
            isPrimary: true,
            verificationStatus: 'VERIFIED',
            sslStatus: 'ACTIVE',
          },
          {
            tenantId: tenant.id,
            domain: `${input.slug}.${env.TENANT_BASE_DOMAIN}`,
            isPrimary: false,
            verificationStatus: 'VERIFIED',
            sslStatus: 'ACTIVE',
          },
        ],
      });

      // Default Branding
      await tx.tenantBranding.create({
        data: {
          tenantId: tenant.id,
          displayName: input.name,
          tagline: 'Premium Comfortable Co-Living',
          primaryColor: '#059669',
          secondaryColor: '#ECFDF5',
          email: input.owner.email,
          phone: input.owner.mobile,
          address: input.address || `${input.city}, India`,
          showPoweredBy: true,
        },
      });

      // Default Settings
      await tx.tenantSettings.create({
        data: {
          tenantId: tenant.id,
          timezone: 'Asia/Kolkata',
          currency: 'INR',
          billingDay: 1,
          kycMandatory: true,
          agreementMandatory: true,
          paymentMandatoryBeforeCheckin: true,
        },
      });

      // Initial Public Profile
      const publicProfile = await tx.tenantPublicProfile.create({
        data: {
          tenantId: tenant.id,
          slug: input.slug,
          name: input.name,
          shortDescription: `${input.name} is a verified PG in ${input.city}.`,
          description: `${input.name} provides clean, safe, and comfortable living spaces with modern amenities.`,
          visibility: 'PUBLIC',
          customUrl: input.customUrl ?? null,
          genderPolicy: input.genderPolicy ?? 'COED',
          foodIncluded: false,
          startingPricePaise: input.startingPricePaise ?? 800000,
          city: input.city,
          locality: input.locality ?? null,
          address: input.address ?? null,
          state: input.state ?? null,
          pincode: input.pincode ?? null,
          latitude: input.latitude ?? null,
          longitude: input.longitude ?? null,
          contactPhone: input.owner.mobile,
          contactEmail: input.owner.email,
          publishedAt: new Date(),
        },
      });

      return { tenant, ownerUser, publicProfile };
    });

    // Log platform audit
    await this.prisma.raw.auditLog.create({
      data: {
        tenantId: result.tenant.id,
        userId: creatorId,
        action: 'TENANT_CREATED',
        entityType: 'Tenant',
        entityId: result.tenant.id,
        metadata: {
          name: result.tenant.name,
          slug: result.tenant.slug,
          ownerEmail: result.ownerUser.email,
          city: input.city,
        },
      },
    });

    // Automatically provision initial trial subscription
    const subscription = await this.subscriptions.createInitialTrial(
      result.tenant.id,
      (input as any).planId || undefined,
    );

    return { ...result, subscription };
  }

  /**
   * Update Tenant details or Lifecycle Status (ACTIVE, SUSPENDED, DEACTIVATED)
   */
  async updateTenant(id: string, input: UpdateTenantInput, actorId?: string) {
    const existing = await this.prisma.raw.tenant.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Tenant with ID ${id} not found`);
    }

    const updated = await this.prisma.raw.$transaction(async (tx) => {
      const tenant = await tx.tenant.update({
        where: { id },
        data: {
          ...(input.name ? { name: input.name } : {}),
          ...(input.status ? { status: input.status } : {}),
        },
      });

      // If status changed to SUSPENDED or DEACTIVATED, automatically unlist public profile
      if (input.status === 'SUSPENDED' || input.status === 'DEACTIVATED') {
        await tx.tenantPublicProfile.updateMany({
          where: { tenantId: id },
          data: { visibility: 'SUSPENDED' },
        });
      } else if (input.status === 'ACTIVE') {
        await tx.tenantPublicProfile.updateMany({
          where: { tenantId: id },
          data: { visibility: 'PUBLIC' },
        });
      }

      return tenant;
    });

    await this.prisma.raw.auditLog.create({
      data: {
        tenantId: id,
        userId: actorId,
        action: input.status ? 'TENANT_STATUS_CHANGED' : 'TENANT_UPDATED',
        entityType: 'Tenant',
        entityId: id,
        metadata: {
          fromStatus: existing.status,
          toStatus: input.status ?? existing.status,
          updatedFields: Object.keys(input),
        },
      },
    });

    const publicProfile = await this.prisma.raw.tenantPublicProfile.findUnique({
      where: { tenantId: id },
    });

    return { ...updated, publicProfile };
  }

  /**
   * Assign or Change Tenant Owner
   */
  async assignOwner(
    tenantId: string,
    payload: string | { ownerId?: string; email?: string; fullName?: string; mobile?: string },
    actorId?: string,
  ) {
    const tenant = await this.prisma.raw.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) throw new NotFoundException('Tenant not found');

    let user: any;
    if (typeof payload === 'string') {
      user = await this.prisma.raw.user.findUnique({ where: { id: payload } });
    } else if (payload.ownerId) {
      user = await this.prisma.raw.user.findUnique({ where: { id: payload.ownerId } });
    } else if (payload.email) {
      user = await this.prisma.raw.user.findFirst({ where: { email: payload.email } });
      if (!user) {
        const passwordHash = await argon2.hash('Password123!');
        const mobile = payload.mobile
          ? (payload.mobile.startsWith('+') ? payload.mobile : `+91${payload.mobile}`)
          : `+91${Date.now().toString().slice(-10)}`;
        user = await this.prisma.raw.user.create({
          data: {
            email: payload.email,
            mobile,
            passwordHash,
            status: 'ACTIVE',
          },
        });
      }
    }

    if (!user) throw new NotFoundException('User not found');

    await this.prisma.raw.$transaction(async (tx) => {
      // Remove prior PG_OWNER memberships
      await tx.tenantMembership.deleteMany({
        where: { tenantId, role: RoleCode.PG_OWNER },
      });

      // Create new PG_OWNER membership
      await tx.tenantMembership.create({
        data: {
          tenantId,
          userId: user.id,
          role: RoleCode.PG_OWNER,
        },
      });
    });

    await this.prisma.raw.auditLog.create({
      data: {
        tenantId,
        userId: actorId,
        action: 'OWNER_ASSIGNED',
        entityType: 'Tenant',
        entityId: tenantId,
        metadata: { newOwnerId: user.id, newOwnerEmail: user.email },
      },
    });

    return {
      success: true,
      message: `Owner assigned to ${user.email}`,
      data: { owner: user },
      owner: user,
    };
  }

  /**
   * Platform-wide Search across PGs, Owners, Cities, Properties
   */
  async globalSearch(query: string) {
    const term = query.trim();
    if (!term) return { pgs: [], properties: [], owners: [] };

    const [pgs, properties, owners] = await Promise.all([
      this.prisma.raw.tenant.findMany({
        where: {
          OR: [
            { name: { contains: term, mode: 'insensitive' } },
            { slug: { contains: term, mode: 'insensitive' } },
            { publicProfile: { city: { contains: term, mode: 'insensitive' } } },
            { publicProfile: { locality: { contains: term, mode: 'insensitive' } } },
          ],
        },
        take: 10,
        select: {
          id: true,
          name: true,
          slug: true,
          status: true,
          publicProfile: { select: { city: true, locality: true } },
        },
      }),
      this.prisma.raw.property.findMany({
        where: {
          OR: [
            { name: { contains: term, mode: 'insensitive' } },
            { city: { contains: term, mode: 'insensitive' } },
          ],
        },
        take: 10,
        select: {
          id: true,
          name: true,
          city: true,
          tenant: { select: { id: true, name: true } },
        },
      }),
      this.prisma.raw.user.findMany({
        where: {
          OR: [
            { email: { contains: term, mode: 'insensitive' } },
            { mobile: { contains: term } },
          ],
        },
        take: 10,
        select: {
          id: true,
          email: true,
          mobile: true,
          memberships: {
            select: { role: true, tenant: { select: { id: true, name: true } } },
          },
        },
      }),
    ]);

    return { tenants: pgs, pgs, properties, owners };
  }

  /**
   * Platform-wide Activity Log Feed
   */
  async getPlatformActivity(query: { page?: number; limit?: number; action?: string }) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;
    const skip = (page - 1) * limit;

    const where = query.action ? { action: query.action } : {};

    const [logs, total] = await Promise.all([
      this.prisma.raw.auditLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, email: true, mobile: true } },
          tenant: { select: { id: true, name: true, slug: true } },
        },
      }),
      this.prisma.raw.auditLog.count({ where }),
    ]);

    const items = logs.map((l) => ({
      id: l.id,
      action: l.action,
      entityType: l.entityType,
      entityId: l.entityId,
      actor: l.user?.email || l.user?.mobile || 'System',
      tenant: l.tenant ? { id: l.tenant.id, name: l.tenant.name, slug: l.tenant.slug } : null,
      metadata: l.metadata,
      createdAt: l.createdAt,
    }));

    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async listUsers(params: { search?: string; role?: string; page?: number; limit?: number }) {
    const page = params.page && params.page > 0 ? params.page : 1;
    const limit = params.limit && params.limit > 0 ? Math.min(params.limit, 100) : 50;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (params.search?.trim()) {
      const q = params.search.trim();
      where.OR = [
        { email: { contains: q, mode: 'insensitive' } },
        { mobile: { contains: q, mode: 'insensitive' } },
      ];
    }
    if (params.role && params.role !== 'ALL') {
      where.userRoles = { some: { role: { code: params.role } } };
    }

    const [users, total] = await Promise.all([
      this.prisma.raw.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          userRoles: { include: { role: true } },
          memberships: { include: { tenant: { select: { id: true, name: true, slug: true } } } },
        },
      }),
      this.prisma.raw.user.count({ where }),
    ]);

    return {
      items: users.map((u) => ({
        id: u.id,
        email: u.email,
        mobile: u.mobile,
        status: u.status,
        isPlatformSuperAdmin: u.isPlatformSuperAdmin,
        roles: u.userRoles.map((ur) => ur.role.code),
        tenants: u.memberships.map((m) => ({
          id: m.tenant.id,
          name: m.tenant.name,
          roleCode: m.role,
        })),
        createdAt: u.createdAt,
      })),
      total,
      page,
      limit,
    };
  }

  async listGlobalProperties(params: { search?: string; city?: string; page?: number; limit?: number }) {
    const page = params.page && params.page > 0 ? params.page : 1;
    const limit = params.limit && params.limit > 0 ? Math.min(params.limit, 100) : 50;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (params.search?.trim()) {
      const q = params.search.trim();
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { city: { contains: q, mode: 'insensitive' } },
      ];
    }
    if (params.city && params.city !== 'ALL') {
      where.city = { equals: params.city, mode: 'insensitive' };
    }

    const [properties, total] = await Promise.all([
      this.prisma.raw.property.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.raw.property.count({ where }),
    ]);

    const propIds = properties.map((p) => p.id);
    const tenantIds = Array.from(new Set(properties.map((p) => p.tenantId)));
    const [tenants, beds] = await Promise.all([
      this.prisma.raw.tenant.findMany({
        where: { id: { in: tenantIds } },
        select: { id: true, name: true },
      }),
      this.prisma.raw.bed.findMany({
        where: { room: { floor: { building: { propertyId: { in: propIds } } } } },
        select: {
          status: true,
          room: { select: { floor: { select: { building: { select: { propertyId: true } } } } } },
        },
      }),
    ]);
    const tenantNameById = new Map(tenants.map((t) => [t.id, t.name]));

    return {
      items: properties.map((p) => {
        const propBeds = beds.filter((b) => b.room.floor.building.propertyId === p.id);
        const totalBeds = propBeds.length;
        const occupiedBeds = propBeds.filter((b) => b.status === 'OCCUPIED').length;
        return {
          id: p.id,
          name: p.name,
          city: p.city,
          state: p.state,
          status: p.status,
          tenantId: p.tenantId,
          tenantName: tenantNameById.get(p.tenantId) || 'Unknown',
          totalBeds,
          occupiedBeds,
          occupancyRate: totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0,
        };
      }),
      total,
      page,
      limit,
    };
  }

  async getRevenueSummary() {
    const payments = await (this.prisma.raw as any).subscriptionPayment.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        tenant: { select: { id: true, name: true, slug: true } },
        invoice: { include: { plan: { select: { name: true } } } },
      },
    });
    const totalSuccessPaise = payments
      .filter((p: any) => p.status === 'SUCCESS')
      .reduce((acc: number, p: any) => acc + (p.amountPaise || 0), 0);

    return {
      totalSuccessPaise,
      items: payments.map((p: any) => ({
        id: p.id,
        paymentNumber: p.paymentNumber,
        tenantId: p.tenantId,
        tenantName: p.tenant?.name || 'Unknown',
        planName: p.invoice?.plan?.name || 'Plan',
        amountPaise: p.amountPaise,
        status: p.status,
        provider: p.provider,
        paidAt: p.paidAt,
        createdAt: p.createdAt,
      })),
    };
  }

  async getPayoutsSummary() {
    const tenants = await this.prisma.raw.tenant.findMany({
      take: 50,
      include: {
        payments: {
          where: { status: 'SUCCESS' },
          select: { amountPaise: true },
        },
      },
    });

    const items = tenants.map((t) => {
      const grossPaise = t.payments.reduce((acc, p) => acc + p.amountPaise, 0);
      const commissionPaise = Math.round(grossPaise * 0.02);
      const netPayoutPaise = grossPaise - commissionPaise;
      return {
        tenantId: t.id,
        tenantName: t.name,
        slug: t.slug,
        grossCollectedPaise: grossPaise,
        platformCommissionPaise: commissionPaise,
        netPayoutPaise,
        status: grossPaise > 0 ? 'READY' : 'NO_BALANCE',
      };
    });

    return { items };
  }

  async approveTenant(tenantId: string, actorUserId?: string) {
    const tenant = await this.prisma.raw.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) throw new NotFoundException('Tenant not found');

    await this.prisma.raw.$transaction(async (tx: any) => {
      await tx.tenant.update({
        where: { id: tenantId },
        data: { status: 'ACTIVE' },
      });

      const owners = await tx.tenantMembership.findMany({
        where: { tenantId, role: 'PG_OWNER' },
        select: { userId: true },
      });
      if (owners.length > 0) {
        await tx.user.updateMany({
          where: { id: { in: owners.map((o: any) => o.userId) } },
          data: { status: 'ACTIVE' },
        });
      }

      await tx.subscription.updateMany({
        where: { tenantId, status: { in: ['PAST_DUE', 'TRIAL'] } },
        data: { status: 'ACTIVE' },
      });
    });

    await this.prisma.raw.auditLog.create({
      data: {
        action: 'TENANT_APPROVED_BY_SUPER_ADMIN',
        entityType: 'Tenant',
        entityId: tenantId,
        tenantId,
        userId: actorUserId,
      },
    });

    return { tenantId, status: 'ACTIVE', approved: true };
  }
}
