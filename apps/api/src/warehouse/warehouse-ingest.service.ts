import { Injectable, Logger } from '@nestjs/common';
import { createHash } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { OutboxService } from '../outbox/outbox.service';

@Injectable()
export class WarehouseIngestService {
  private readonly logger = new Logger(WarehouseIngestService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly outbox: OutboxService,
  ) {}

  /**
   * Helper to compute SHA-256 row hash for SCD Type 2 change detection
   */
  computeHash(obj: Record<string, any>): string {
    const sorted = Object.keys(obj)
      .sort()
      .reduce((acc: any, key) => {
        acc[key] = obj[key];
        return acc;
      }, {});
    return createHash('sha256').update(JSON.stringify(sorted)).digest('hex');
  }

  /**
   * 1. Capture & Land: Pull pending events from Outbox and append to Raw layer
   * 2. Stage: Deduplicate on event_id, enforce non-null tenant_id
   * 3. Marts: Append facts idempotently and publish outbox
   */
  async ingestFromOutbox(batchSize = 200) {
    const pendingEvents = await this.outbox.getPendingEvents(batchSize);
    if (!pendingEvents.length) {
      return { ingestedCount: 0, processedCount: 0 };
    }

    let processedCount = 0;

    for (const event of pendingEvents) {
      try {
        await this.prisma.raw.$transaction(async (tx: any) => {
          // 1. Raw Layer (Append-only)
          await tx.warehouseRawEvent.create({
            data: {
              eventId: event.eventId,
              eventType: event.eventType,
              tenantId: event.tenantId,
              payload: event.payload as any,
              offset: BigInt(event.aggregateVersion || 0),
              ingestedAt: new Date(),
            },
          });

          // 2. Staging Layer (Dedupe on event_id)
          const existingStaging = await tx.warehouseStagingEvent.findUnique({
            where: { eventId: event.eventId },
          });

          if (!existingStaging) {
            const newerProcessed = await tx.warehouseStagingEvent.findFirst({
              where: {
                tenantId: event.tenantId,
                aggregateId: event.aggregateId,
                eventType: event.eventType,
                aggregateVersion: { gt: event.aggregateVersion },
              },
            });

            await tx.warehouseStagingEvent.create({
              data: {
                eventId: event.eventId,
                eventType: event.eventType,
                tenantId: event.tenantId,
                aggregateId: event.aggregateId,
                aggregateVersion: event.aggregateVersion,
                occurredAt: event.occurredAt,
                payload: event.payload as any,
                processed: true,
                ingestedAt: new Date(),
              },
            });

            // 3. Marts: Append Facts (ignore out-of-order events older than stored aggregateVersion)
            if (!newerProcessed) {
              await this.processFactFromEvent(tx, event);
            }
          }

          // 4. Mark Outbox as Published
          await tx.outboxEvent.update({
            where: { eventId: event.eventId },
            data: {
              status: 'PUBLISHED',
              publishedAt: new Date(),
            },
          });
        });

        processedCount++;
      } catch (err: any) {
        this.logger.error(
          `Failed processing outbox event ${event.eventId}: ${err.message}`,
          err.stack,
        );
        await this.outbox.markFailed(event.eventId, err.message);
      }
    }

    this.logger.log(`Ingested and processed ${processedCount} outbox events into warehouse`);
    return { ingestedCount: pendingEvents.length, processedCount };
  }

  /**
   * Process and append facts according to event type
   */
  private async processFactFromEvent(tx: any, event: any) {
    const payload = event.payload as Record<string, any>;

    switch (event.eventType) {
      case 'billing.invoice.issued': {
        const totalAmount = BigInt(payload.totalAmount || payload.amount || 0);
        const taxAmount = BigInt(payload.taxAmount || 0);

        await tx.factInvoiceIssued.upsert({
          where: {
            tenantId_invoiceId: {
              tenantId: event.tenantId,
              invoiceId: payload.invoiceId || event.aggregateId,
            },
          },
          create: {
            invoiceId: payload.invoiceId || event.aggregateId,
            tenantId: event.tenantId,
            stayId: payload.stayId || null,
            residentId: payload.residentId || null,
            totalAmount,
            taxAmount,
            currency: payload.currency || 'INR',
            issuedAt: new Date(payload.issuedAt || event.occurredAt),
            dueAt: new Date(payload.dueAt || event.occurredAt),
            eventId: event.eventId,
            ingestedAt: new Date(),
          },
          update: {
            totalAmount,
            taxAmount,
          },
        });
        break;
      }

      case 'payments.payment.verified': {
        const amount = BigInt(payload.amount || payload.amountPaise || 0);

        await tx.factPayment.upsert({
          where: {
            tenantId_paymentId: {
              tenantId: event.tenantId,
              paymentId: payload.paymentId || event.aggregateId,
            },
          },
          create: {
            paymentId: payload.paymentId || event.aggregateId,
            tenantId: event.tenantId,
            invoiceId: payload.invoiceId,
            stayId: payload.stayId || null,
            amount,
            currency: payload.currency || 'INR',
            method: payload.method || 'OTHER',
            status: payload.status || 'SUCCESS',
            verifiedAt: new Date(payload.verifiedAt || event.occurredAt),
            eventId: event.eventId,
            ingestedAt: new Date(),
          },
          update: {
            amount,
            status: payload.status || 'SUCCESS',
          },
        });
        break;
      }

      case 'stay.checkout.completed': {
        await tx.factStay.upsert({
          where: {
            tenantId_stayId: {
              tenantId: event.tenantId,
              stayId: payload.stayId || event.aggregateId,
            },
          },
          create: {
            stayId: payload.stayId || event.aggregateId,
            tenantId: event.tenantId,
            residentId: payload.residentId || 'unknown',
            bedId: payload.bedId || 'unknown',
            startedAt: new Date(payload.startedAt || event.occurredAt),
            endedAt: new Date(payload.endedAt || event.occurredAt),
            checkoutStatus: 'COMPLETED',
            depositAmount: BigInt(payload.depositAmount || 0),
            ingestedAt: new Date(),
          },
          update: {
            endedAt: new Date(payload.endedAt || event.occurredAt),
            checkoutStatus: 'COMPLETED',
          },
        });
        break;
      }

      case 'platform.subscription.payment': {
        await tx.factPlatformSubscriptionPayment.upsert({
          where: { paymentId: payload.paymentId || event.aggregateId },
          create: {
            paymentId: payload.paymentId || event.aggregateId,
            tenantId: event.tenantId,
            planId: payload.planId,
            amount: BigInt(payload.amount || payload.amountPaise || 0),
            currency: payload.currency || 'INR',
            verifiedAt: new Date(payload.verifiedAt || event.occurredAt),
            eventId: event.eventId,
            ingestedAt: new Date(),
          },
          update: {
            amount: BigInt(payload.amount || payload.amountPaise || 0),
          },
        });
        break;
      }

      case 'payments.payment.reversed': {
        const revAmount = -Math.abs(Number(payload.amount || payload.amountPaise || 0));
        const basePaymentId = payload.paymentId || event.aggregateId;
        const reversalPaymentId = `${basePaymentId}:rev:${payload.refundId || event.eventId}`;

        await tx.factPayment.upsert({
          where: {
            tenantId_paymentId: {
              tenantId: event.tenantId,
              paymentId: reversalPaymentId,
            },
          },
          create: {
            paymentId: reversalPaymentId,
            tenantId: event.tenantId,
            invoiceId: payload.invoiceId || 'unknown',
            stayId: payload.stayId || null,
            amount: BigInt(revAmount),
            currency: payload.currency || 'INR',
            method: payload.method || 'OTHER',
            status: 'REVERSED',
            verifiedAt: new Date(payload.reversedAt || event.occurredAt),
            eventId: event.eventId,
            ingestedAt: new Date(),
          },
          update: {},
        });
        break;
      }

      case 'inventory.occupancy.changed': {
        const bedId = payload.bedId || event.aggregateId;
        const eventDate = new Date(payload.timestamp || event.occurredAt);
        const dateOnly = new Date(
          Date.UTC(eventDate.getUTCFullYear(), eventDate.getUTCMonth(), eventDate.getUTCDate()),
        );
        const bed = await tx.bed.findUnique({
          where: { id: bedId },
          include: { room: { include: { floor: { include: { building: true } } } } },
        });
        const propertyId = bed?.room?.floor?.building?.propertyId || 'unknown';
        const isOccupied = payload.status === 'OCCUPIED';

        await tx.factOccupancyDaily.upsert({
          where: {
            tenantId_bedId_date: {
              tenantId: event.tenantId,
              bedId,
              date: dateOnly,
            },
          },
          create: {
            tenantId: event.tenantId,
            propertyId,
            bedId,
            date: dateOnly,
            isOccupied,
            residentId: isOccupied ? payload.residentId || null : null,
            allocationId: null,
            ingestedAt: new Date(),
          },
          update: {
            isOccupied,
            propertyId,
            residentId: isOccupied ? payload.residentId || null : null,
          },
        });
        break;
      }

      case 'mess.charge.posted': {
        const messChargeId = payload.messChargeId || event.aggregateId;
        await tx.factMessCharge.upsert({
          where: {
            tenantId_messChargeId: {
              tenantId: event.tenantId,
              messChargeId,
            },
          },
          create: {
            messChargeId,
            tenantId: event.tenantId,
            residentId: payload.residentId || 'tenant-aggregate',
            amount: BigInt(payload.amount || payload.amountPaise || 0),
            currency: payload.currency || 'INR',
            chargeDate: new Date(payload.headcountDate || payload.chargeDate || event.occurredAt),
            eventId: event.eventId,
            ingestedAt: new Date(),
          },
          update: {
            amount: BigInt(payload.amount || payload.amountPaise || 0),
          },
        });
        break;
      }

      default:
        // Other domain events are retained in raw & staging layers
        break;
    }
  }

  /**
   * Sync and version dimensions with SCD Type 2 tracking
   */
  async syncDimensions() {
    this.logger.log('Starting SCD2 dimension synchronization...');
    const now = new Date();

    // 1. DimTenant (Type 1)
    const tenants = await (this.prisma.raw as any).tenant.findMany();
    for (const t of tenants) {
      const hash = this.computeHash({ name: t.name, slug: t.slug, city: t.city });
      const current = await (this.prisma.raw as any).dimTenant.findFirst({
        where: { tenantId: t.id, isCurrent: true },
      });

      if (!current) {
        await (this.prisma.raw as any).dimTenant.create({
          data: {
            tenantId: t.id,
            name: t.name,
            slug: t.slug,
            city: t.city || null,
            isActive: t.status === 'ACTIVE',
            validFrom: now,
            isCurrent: true,
            rowHash: hash,
          },
        });
      } else if (current.rowHash !== hash) {
        await (this.prisma.raw as any).dimTenant.update({
          where: { surrogateKey: current.surrogateKey },
          data: {
            name: t.name,
            slug: t.slug,
            city: t.city || null,
            isActive: t.status === 'ACTIVE',
            rowHash: hash,
          },
        });
      }
    }

    // 2. DimRoom (SCD Type 2: default rent amount & room number)
    const rooms = await (this.prisma.raw as any).room.findMany({
      include: { roomType: true },
    });
    for (const r of rooms) {
      const hash = this.computeHash({
        roomNumber: r.number,
        roomType: r.roomType?.name || '',
      });

      const current = await (this.prisma.raw as any).dimRoom.findFirst({
        where: { tenantId: r.tenantId, roomId: r.id, isCurrent: true },
      });

      if (!current) {
        await (this.prisma.raw as any).dimRoom.create({
          data: {
            tenantId: r.tenantId,
            roomId: r.id,
            roomNumber: r.number,
            roomType: r.roomType?.name || null,
            defaultRentAmount: BigInt(r.roomType?.capacity || 1) * 1000000n,
            currency: 'INR',
            validFrom: now,
            isCurrent: true,
            rowHash: hash,
          },
        });
      } else if (current.rowHash !== hash) {
        // Close old version
        await (this.prisma.raw as any).dimRoom.update({
          where: { surrogateKey: current.surrogateKey },
          data: {
            validTo: now,
            isCurrent: false,
          },
        });
        // Insert new version
        await (this.prisma.raw as any).dimRoom.create({
          data: {
            tenantId: r.tenantId,
            roomId: r.id,
            roomNumber: r.number,
            roomType: r.roomType?.name || null,
            defaultRentAmount: current.defaultRentAmount,
            currency: 'INR',
            validFrom: now,
            isCurrent: true,
            rowHash: hash,
          },
        });
      }
    }

    // 3. DimBed (SCD Type 2: bed label & status)
    const beds = await (this.prisma.raw as any).bed.findMany();
    for (const b of beds) {
      const hash = this.computeHash({ label: b.label, status: b.status });
      const current = await (this.prisma.raw as any).dimBed.findFirst({
        where: { tenantId: b.tenantId, bedId: b.id, isCurrent: true },
      });

      if (!current) {
        await (this.prisma.raw as any).dimBed.create({
          data: {
            tenantId: b.tenantId,
            bedId: b.id,
            roomId: b.roomId,
            bedLabel: b.label,
            status: b.status,
            validFrom: now,
            isCurrent: true,
            rowHash: hash,
          },
        });
      } else if (current.rowHash !== hash) {
        await (this.prisma.raw as any).dimBed.update({
          where: { surrogateKey: current.surrogateKey },
          data: { validTo: now, isCurrent: false },
        });
        await (this.prisma.raw as any).dimBed.create({
          data: {
            tenantId: b.tenantId,
            bedId: b.id,
            roomId: b.roomId,
            bedLabel: b.label,
            status: b.status,
            validFrom: now,
            isCurrent: true,
            rowHash: hash,
          },
        });
      }
    }

    // 4. DimRentPlan (SCD Type 2: rent & deposit amounts)
    const rentPlans = await (this.prisma.raw as any).rentPlan.findMany();
    for (const rp of rentPlans) {
      const hash = this.computeHash({
        name: rp.name,
        rent: rp.rentPaise,
        deposit: rp.depositPaise,
      });
      const current = await (this.prisma.raw as any).dimRentPlan.findFirst({
        where: { tenantId: rp.tenantId, planId: rp.id, isCurrent: true },
      });

      if (!current) {
        await (this.prisma.raw as any).dimRentPlan.create({
          data: {
            tenantId: rp.tenantId,
            planId: rp.id,
            name: rp.name,
            rentAmount: BigInt(rp.rentPaise),
            depositAmount: BigInt(rp.depositPaise),
            currency: 'INR',
            validFrom: now,
            isCurrent: true,
            rowHash: hash,
          },
        });
      } else if (current.rowHash !== hash) {
        await (this.prisma.raw as any).dimRentPlan.update({
          where: { surrogateKey: current.surrogateKey },
          data: { validTo: now, isCurrent: false },
        });
        await (this.prisma.raw as any).dimRentPlan.create({
          data: {
            tenantId: rp.tenantId,
            planId: rp.id,
            name: rp.name,
            rentAmount: BigInt(rp.rentPaise),
            depositAmount: BigInt(rp.depositPaise),
            currency: 'INR',
            validFrom: now,
            isCurrent: true,
            rowHash: hash,
          },
        });
      }
    }

    // 5. DimResident (Type 1)
    const residents = await (this.prisma.raw as any).resident.findMany({
      include: { profile: true, user: true },
    });
    for (const res of residents) {
      await (this.prisma.raw as any).dimResident.upsert({
        where: {
          tenantId_residentId: {
            tenantId: res.tenantId,
            residentId: res.id,
          },
        },
        create: {
          tenantId: res.tenantId,
          residentId: res.id,
          userId: res.userId || null,
          fullName: res.profile?.fullName || 'Resident',
          phone: res.user?.mobile || null,
          email: res.user?.email || null,
          status: res.lifecycleStatus || 'ACTIVE',
        },
        update: {
          userId: res.userId || null,
          fullName: res.profile?.fullName || 'Resident',
          phone: res.user?.mobile || null,
          email: res.user?.email || null,
          status: res.lifecycleStatus || 'ACTIVE',
        },
      });
    }

    // 6. DimUserKyc (SCD Type 2: DigiLocker/KYC status over time across PGs)
    const kycRows = await (this.prisma.raw as any).residentKyc.findMany({
      include: { resident: { select: { userId: true } } },
    });
    for (const k of kycRows) {
      const userId = k.resident?.userId || k.residentId;
      const hash = this.computeHash({ status: k.status, provider: k.provider });
      const current = await (this.prisma.raw as any).dimUserKyc.findFirst({
        where: { userId, isCurrent: true },
      });

      if (!current) {
        await (this.prisma.raw as any).dimUserKyc.create({
          data: {
            userId,
            kycId: k.id,
            status: k.status,
            provider: k.provider,
            validFrom: k.verifiedAt || k.createdAt || now,
            isCurrent: true,
            rowHash: hash,
          },
        });
      } else if (current.rowHash !== hash) {
        await (this.prisma.raw as any).dimUserKyc.update({
          where: { surrogateKey: current.surrogateKey },
          data: { validTo: now, isCurrent: false },
        });
        await (this.prisma.raw as any).dimUserKyc.create({
          data: {
            userId,
            kycId: k.id,
            status: k.status,
            provider: k.provider,
            validFrom: now,
            isCurrent: true,
            rowHash: hash,
          },
        });
      }
    }

    // 7. DimDate (Standard date spine: trailing 90 days + forward 30 days)
    const monthNames = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];
    for (let offset = -90; offset <= 30; offset++) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + offset));
      const y = d.getUTCFullYear();
      const m = d.getUTCMonth() + 1;
      const day = d.getUTCDate();
      const dateKey = y * 10000 + m * 100 + day;
      const dow = d.getUTCDay();
      await (this.prisma.raw as any).dimDate.upsert({
        where: { dateKey },
        create: {
          dateKey,
          date: d,
          year: y,
          quarter: Math.ceil(m / 3),
          month: m,
          monthName: monthNames[m - 1],
          dayOfWeek: dow,
          isWeekend: dow === 0 || dow === 6,
        },
        update: {},
      });
    }

    this.logger.log('SCD2 dimension synchronization completed.');
    return { success: true };
  }

  /**
   * Daily bed occupancy snapshot job (creates fact_occupancy_daily)
   */
  async snapshotDailyOccupancy(targetDate = new Date()) {
    const dateOnly = new Date(targetDate);
    dateOnly.setHours(0, 0, 0, 0);

    const beds = await (this.prisma.raw as any).bed.findMany({
      include: {
        room: {
          select: {
            floor: {
              select: {
                building: {
                  select: { propertyId: true },
                },
              },
            },
          },
        },
        allocations: {
          where: {
            startsAt: { lte: targetDate },
            OR: [{ endsAt: null }, { endsAt: { gte: targetDate } }],
          },
          include: { stay: true },
          take: 1,
        },
      },
    });

    let count = 0;
    for (const b of beds) {
      const activeAlloc = b.allocations[0];
      const isOccupied = b.status === 'OCCUPIED';

      await (this.prisma.raw as any).factOccupancyDaily.upsert({
        where: {
          tenantId_bedId_date: {
            tenantId: b.tenantId,
            bedId: b.id,
            date: dateOnly,
          },
        },
        create: {
          tenantId: b.tenantId,
          propertyId: b.room?.floor?.building?.propertyId || 'unknown',
          bedId: b.id,
          date: dateOnly,
          isOccupied,
          residentId: activeAlloc?.stay?.residentId || null,
          allocationId: activeAlloc?.id || null,
          ingestedAt: new Date(),
        },
        update: {
          isOccupied,
          propertyId: b.room?.floor?.building?.propertyId || 'unknown',
          residentId: activeAlloc?.stay?.residentId || null,
          allocationId: activeAlloc?.id || null,
        },
      });
      count++;
    }

    this.logger.log(`Created ${count} daily occupancy snapshots for ${dateOnly.toISOString()}`);
    return { count, date: dateOnly };
  }

  /**
   * Backfill historical facts from existing OLTP tables (one-time or recovery)
   */
  async backfillFromOLTP() {
    this.logger.log('Starting historical warehouse facts backfill from OLTP...');

    // 1. Invoices
    const invoices = await (this.prisma.raw as any).invoice.findMany({
      where: { status: { in: ['ISSUED', 'PAID', 'OVERDUE', 'PARTIALLY_PAID'] } },
      include: { stay: true },
    });

    for (const inv of invoices) {
      await (this.prisma.raw as any).factInvoiceIssued.upsert({
        where: {
          tenantId_invoiceId: {
            tenantId: inv.tenantId,
            invoiceId: inv.id,
          },
        },
        create: {
          invoiceId: inv.id,
          tenantId: inv.tenantId,
          stayId: inv.stayId,
          residentId: inv.stay?.residentId,
          totalAmount: BigInt(inv.totalPaise ?? inv.totalAmountPaise ?? 0),
          taxAmount: BigInt(inv.taxPaise ?? inv.taxAmountPaise ?? 0),
          currency: 'INR',
          issuedAt: inv.issuedAt || inv.createdAt,
          dueAt: inv.dueDate,
          eventId: inv.id,
          ingestedAt: new Date(),
        },
        update: {
          totalAmount: BigInt(inv.totalPaise ?? inv.totalAmountPaise ?? 0),
        },
      });
    }

    // 2. Payments (SUCCESS only)
    const payments = await (this.prisma.raw as any).payment.findMany({
      where: { status: 'SUCCESS' },
      include: { invoice: true },
    });

    for (const p of payments) {
      await (this.prisma.raw as any).factPayment.upsert({
        where: {
          tenantId_paymentId: {
            tenantId: p.tenantId,
            paymentId: p.id,
          },
        },
        create: {
          paymentId: p.id,
          tenantId: p.tenantId,
          invoiceId: p.invoiceId,
          stayId: p.invoice?.stayId || null,
          amount: BigInt(p.amountPaise),
          currency: 'INR',
          method: p.method,
          status: 'SUCCESS',
          verifiedAt: p.paidAt || p.createdAt,
          eventId: p.id,
          ingestedAt: new Date(),
        },
        update: {
          amount: BigInt(p.amountPaise),
        },
      });
    }

    // 3. Stays
    const stays = await (this.prisma.raw as any).stay.findMany({
      include: { allocations: { take: 1 } },
    });

    for (const s of stays) {
      await (this.prisma.raw as any).factStay.upsert({
        where: {
          tenantId_stayId: {
            tenantId: s.tenantId,
            stayId: s.id,
          },
        },
        create: {
          stayId: s.id,
          tenantId: s.tenantId,
          residentId: s.residentId,
          bedId: s.allocations[0]?.bedId || 'unknown',
          startedAt: s.checkInDate || s.createdAt,
          endedAt: s.checkOutDate || null,
          checkoutStatus: s.status,
          depositAmount: BigInt(s.depositPaise || 0),
          ingestedAt: new Date(),
        },
        update: {
          endedAt: s.checkOutDate || null,
          checkoutStatus: s.status,
        },
      });
    }

    // 4. Snapshots & Dimensions
    await this.syncDimensions();
    await this.snapshotDailyOccupancy(new Date());

    this.logger.log('Backfill from OLTP completed successfully.');
    return {
      invoicesBackfilled: invoices.length,
      paymentsBackfilled: payments.length,
      staysBackfilled: stays.length,
    };
  }

  /**
   * Section 9.1: Rebuild marts from the raw layer without touching OLTP
   */
  async replayFromRaw(limit = 1000) {
    this.logger.log(`Replaying up to ${limit} raw events into staging & marts...`);
    const rawEvents = await (this.prisma.raw as any).warehouseRawEvent.findMany({
      orderBy: { ingestedAt: 'asc' },
      take: limit,
    });

    let replayedCount = 0;
    for (const raw of rawEvents) {
      await this.prisma.raw.$transaction(async (tx: any) => {
        const staging = await tx.warehouseStagingEvent.findUnique({
          where: { eventId: raw.eventId },
        });

        const aggregateId =
          staging?.aggregateId ||
          (raw.payload as any)?.paymentId ||
          (raw.payload as any)?.invoiceId ||
          (raw.payload as any)?.stayId ||
          (raw.payload as any)?.bedId ||
          raw.eventId;

        if (!staging) {
          await tx.warehouseStagingEvent.create({
            data: {
              eventId: raw.eventId,
              eventType: raw.eventType,
              tenantId: raw.tenantId,
              aggregateId,
              aggregateVersion: Number(raw.offset || 1),
              occurredAt: raw.ingestedAt,
              payload: raw.payload as any,
              processed: true,
              ingestedAt: new Date(),
            },
          });
        }

        await this.processFactFromEvent(tx, {
          eventId: raw.eventId,
          eventType: raw.eventType,
          tenantId: raw.tenantId,
          aggregateId,
          aggregateVersion: Number(raw.offset || 1),
          occurredAt: staging?.occurredAt || raw.ingestedAt,
          payload: raw.payload,
        });
      });
      replayedCount++;
    }

    return {
      rawScanned: rawEvents.length,
      replayedCount,
    };
  }

  /**
   * Section 12: Trace any event_id from Fact -> Staging -> Raw -> Outbox -> AuditLog
   */
  async traceLineage(eventId: string) {
    const [outbox, raw, staging, factInvoice, factPayment, factMess] = await Promise.all([
      (this.prisma.raw as any).outboxEvent.findUnique({ where: { eventId } }),
      (this.prisma.raw as any).warehouseRawEvent.findFirst({ where: { eventId } }),
      (this.prisma.raw as any).warehouseStagingEvent.findUnique({ where: { eventId } }),
      (this.prisma.raw as any).factInvoiceIssued.findFirst({ where: { eventId } }),
      (this.prisma.raw as any).factPayment.findFirst({ where: { eventId } }),
      (this.prisma.raw as any).factMessCharge.findFirst({ where: { eventId } }),
    ]);

    const aggregateId = staging?.aggregateId || outbox?.aggregateId || null;
    const auditLogs = aggregateId
      ? await (this.prisma.raw as any).auditLog.findMany({
          where: { entityId: aggregateId },
          orderBy: { createdAt: 'desc' },
          take: 5,
        })
      : [];

    return {
      eventId,
      outbox,
      raw,
      staging,
      facts: {
        invoice: factInvoice,
        payment: factPayment,
        messCharge: factMess,
      },
      auditLogs,
    };
  }
}
