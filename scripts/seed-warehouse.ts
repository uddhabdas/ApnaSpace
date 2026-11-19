import { PrismaClient } from '@prisma/client';
import { createHash } from 'crypto';

const prisma = new PrismaClient();

function computeHash(obj: Record<string, any>): string {
  const sorted = Object.keys(obj)
    .sort()
    .reduce((acc: any, key) => {
      acc[key] = obj[key];
      return acc;
    }, {});
  return createHash('sha256').update(JSON.stringify(sorted)).digest('hex');
}

async function run() {
  console.log('--- Phase 14 Warehouse Seeding & DQ ---');
  const now = new Date();

  // 1. Backfill DimTenant
  const tenants = await prisma.tenant.findMany();
  console.log(`Syncing ${tenants.length} tenants into dim_tenant...`);
  for (const t of tenants) {
    const hash = computeHash({ name: t.name, slug: t.slug, city: t.city });
    const current = await (prisma as any).dimTenant.findFirst({
      where: { tenantId: t.id, isCurrent: true },
    });
    if (!current) {
      await (prisma as any).dimTenant.create({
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
    }
  }

  // 2. Backfill DimRoom (SCD2)
  const rooms = await prisma.room.findMany({ include: { roomType: true } });
  console.log(`Syncing ${rooms.length} rooms into dim_room...`);
  for (const r of rooms) {
    const hash = computeHash({ roomNumber: r.number, roomType: r.roomType?.name || '' });
    const current = await (prisma as any).dimRoom.findFirst({
      where: { tenantId: r.tenantId, roomId: r.id, isCurrent: true },
    });
    if (!current) {
      await (prisma as any).dimRoom.create({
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
    }
  }

  // 3. Backfill DimBed (SCD2)
  const beds = await prisma.bed.findMany();
  console.log(`Syncing ${beds.length} beds into dim_bed...`);
  for (const b of beds) {
    const hash = computeHash({ label: b.label, status: b.status });
    const current = await (prisma as any).dimBed.findFirst({
      where: { tenantId: b.tenantId, bedId: b.id, isCurrent: true },
    });
    if (!current) {
      await (prisma as any).dimBed.create({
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

  // 4. Backfill FactInvoiceIssued
  const invoices = await prisma.invoice.findMany({
    where: { status: { in: ['ISSUED', 'PAID', 'OVERDUE', 'PARTIALLY_PAID'] } },
    include: { stay: true },
  });
  console.log(`Backfilling ${invoices.length} invoices into fact_invoice_issued...`);
  for (const inv of invoices) {
    await (prisma as any).factInvoiceIssued.upsert({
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
        totalAmount: BigInt(inv.totalPaise),
        taxAmount: BigInt(0),
        currency: 'INR',
        issuedAt: inv.issuedAt || inv.createdAt,
        dueAt: inv.dueDate,
        eventId: inv.id,
        ingestedAt: new Date(),
      },
      update: { totalAmount: BigInt(inv.totalPaise) },
    });
  }

  // 5. Backfill FactPayment
  const payments = await prisma.payment.findMany({
    where: { status: 'SUCCESS' },
    include: { invoice: true },
  });
  console.log(`Backfilling ${payments.length} verified payments into fact_payment...`);
  for (const p of payments) {
    await (prisma as any).factPayment.upsert({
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
        verifiedAt: p.receivedAt || p.createdAt,
        eventId: p.id,
        ingestedAt: new Date(),
      },
      update: { amount: BigInt(p.amountPaise) },
    });
  }

  // 6. Snapshot Daily Occupancy
  const dateOnly = new Date();
  dateOnly.setHours(0, 0, 0, 0);
  console.log(`Creating daily occupancy snapshots for ${dateOnly.toISOString().split('T')[0]}...`);
  for (const b of beds) {
    const isOccupied = b.status === 'OCCUPIED';
    await (prisma as any).factOccupancyDaily.upsert({
      where: {
        tenantId_bedId_date: {
          tenantId: b.tenantId,
          bedId: b.id,
          date: dateOnly,
        },
      },
      create: {
        tenantId: b.tenantId,
        propertyId: 'default',
        bedId: b.id,
        date: dateOnly,
        isOccupied,
        ingestedAt: new Date(),
      },
      update: { isOccupied },
    });
  }

  console.log('✅ Warehouse Seeding & Marts Backfill Completed!');
}

run()
  .catch((e) => {
    console.error('Error seeding warehouse:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

