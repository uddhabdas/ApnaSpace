import { config as loadDotenv } from 'dotenv';
import { resolve } from 'node:path';
import { PrismaClient, RoleCode, BedStatus, ResidentLifecycleStatus, StayStatus, InvoiceStatus, PaymentStatus, PaymentProvider, ComplaintStatus, DomainVerificationStatus, SslStatus } from '@prisma/client';
import * as argon2 from 'argon2';

loadDotenv({ path: resolve(__dirname, '../../../.env') });

const prisma = new PrismaClient();

const FEATURES = [
  'kyc_enabled',
  'esign_enabled',
  'online_payment_enabled',
  'whatsapp_enabled',
  'mess_enabled',
  'inventory_enabled',
  'marketplace_enabled',
  'online_checkout_enabled',
] as const;

/** Prefer mobile as the stable identity; update email when demo identities change. */
async function upsertStaffUser(opts: {
  mobile: string;
  email: string;
  passwordHash: string;
}) {
  const existing = await prisma.user.findFirst({
    where: { OR: [{ mobile: opts.mobile }, { email: opts.email }] },
  });
  if (existing) {
    return prisma.user.update({
      where: { id: existing.id },
      data: {
        mobile: opts.mobile,
        email: opts.email,
        passwordHash: opts.passwordHash,
        status: 'ACTIVE',
      },
    });
  }
  return prisma.user.create({
    data: {
      mobile: opts.mobile,
      email: opts.email,
      passwordHash: opts.passwordHash,
      status: 'ACTIVE',
    },
  });
}

async function seedRoles() {
  const defs: { code: RoleCode; name: string }[] = [
    { code: 'PLATFORM_SUPER_ADMIN', name: 'Platform Super Admin' },
    { code: 'PG_OWNER', name: 'PG Owner' },
    { code: 'PG_MANAGER', name: 'PG Manager' },
    { code: 'PG_STAFF', name: 'PG Staff' },
    { code: 'RESIDENT', name: 'Resident' },
  ];
  const permissions = [
    { code: 'dashboard.read', name: 'Read dashboard' },
    { code: 'residents.invite', name: 'Invite residents' },
    { code: 'beds.allocate', name: 'Allocate beds' },
    { code: 'resident.self', name: 'Resident self-service' },
  ];
  for (const p of permissions) {
    await prisma.permission.upsert({
      where: { code: p.code },
      create: p,
      update: { name: p.name },
    });
  }
  for (const r of defs) {
    await prisma.role.upsert({
      where: { code: r.code },
      create: r,
      update: { name: r.name },
    });
  }
}

async function seedTenant(opts: {
  slug: string;
  name: string;
  city: string;
  domains: string[];
  owner: { mobile: string; email: string; name: string };
  manager: { mobile: string; email: string };
  residentMobile: string;
  otherResidentMobile: string;
}) {
  const passwordHash = await argon2.hash('Password123!');

  const tenant = await prisma.tenant.upsert({
    where: { slug: opts.slug },
    create: { slug: opts.slug, name: opts.name, status: 'ACTIVE' },
    update: { name: opts.name },
  });

  for (const [i, domain] of opts.domains.entries()) {
    await prisma.tenantDomain.upsert({
      where: { domain },
      create: {
        tenantId: tenant.id,
        domain,
        isPrimary: i === 0,
        verificationStatus: DomainVerificationStatus.VERIFIED,
        sslStatus: SslStatus.ACTIVE,
      },
      update: {
        tenantId: tenant.id,
        verificationStatus: DomainVerificationStatus.VERIFIED,
      },
    });
  }

  await prisma.tenantBranding.upsert({
    where: { tenantId: tenant.id },
    create: {
      tenantId: tenant.id,
      displayName: opts.name,
      tagline: 'Comfortable co-living',
      primaryColor: '#1F4B99',
      secondaryColor: '#E8EEF7',
      phone: '+910000000000',
      email: opts.owner.email,
      address: `${opts.city}, India (demo)`,
      showPoweredBy: true,
    },
    update: { displayName: opts.name },
  });

  await prisma.tenantSettings.upsert({
    where: { tenantId: tenant.id },
    create: {
      tenantId: tenant.id,
      timezone: 'Asia/Kolkata',
      currency: 'INR',
      billingDay: 1,
      kycMandatory: true,
      agreementMandatory: true,
      paymentMandatoryBeforeCheckin: true,
    },
    update: {},
  });

  for (const key of FEATURES) {
    await prisma.tenantFeature.upsert({
      where: { tenantId_key: { tenantId: tenant.id, key } },
      create: {
        tenantId: tenant.id,
        key,
        enabled: key !== 'marketplace_enabled',
      },
      update: {},
    });
  }

  const owner = await upsertStaffUser({
    mobile: opts.owner.mobile,
    email: opts.owner.email,
    passwordHash,
  });

  const manager = await upsertStaffUser({
    mobile: opts.manager.mobile,
    email: opts.manager.email,
    passwordHash,
  });

  await prisma.tenantMembership.upsert({
    where: { tenantId_userId: { tenantId: tenant.id, userId: owner.id } },
    create: { tenantId: tenant.id, userId: owner.id, role: RoleCode.PG_OWNER },
    update: { role: RoleCode.PG_OWNER },
  });
  await prisma.tenantMembership.upsert({
    where: { tenantId_userId: { tenantId: tenant.id, userId: manager.id } },
    create: { tenantId: tenant.id, userId: manager.id, role: RoleCode.PG_MANAGER },
    update: { role: RoleCode.PG_MANAGER },
  });

  const ownerRole = await prisma.role.findUniqueOrThrow({ where: { code: RoleCode.PG_OWNER } });
  const managerRole = await prisma.role.findUniqueOrThrow({ where: { code: RoleCode.PG_MANAGER } });
  await prisma.userRole.deleteMany({ where: { userId: owner.id, tenantId: tenant.id } });
  await prisma.userRole.deleteMany({ where: { userId: manager.id, tenantId: tenant.id } });
  await prisma.userRole.create({
    data: { userId: owner.id, roleId: ownerRole.id, tenantId: tenant.id },
  });
  await prisma.userRole.create({
    data: { userId: manager.id, roleId: managerRole.id, tenantId: tenant.id },
  });

  const property = await prisma.property.upsert({
    where: { tenantId_slug: { tenantId: tenant.id, slug: 'main' } },
    create: {
      tenantId: tenant.id,
      name: opts.name,
      displayName: opts.name,
      slug: 'main',
      address: `Demo address, ${opts.city}`,
      city: opts.city,
      state: 'Demo State',
      pincode: '500001',
      description: 'Synthetic demo property for local/CI development.',
      contactPhone: '+910000000000',
      contactEmail: opts.owner.email,
      genderPolicy: 'UNISEX',
      status: 'ACTIVE',
    },
    update: { name: opts.name, displayName: opts.name },
  });

  let building = await prisma.building.findFirst({
    where: { tenantId: tenant.id, propertyId: property.id, code: 'MAIN' },
  });
  if (!building) {
    building = await prisma.building.create({
      data: {
        tenantId: tenant.id,
        propertyId: property.id,
        name: 'Main Building',
        code: 'MAIN',
        numberOfFloors: 4,
        status: 'ACTIVE',
      },
    });
  }

  const roomType = await prisma.roomType.create({
    data: { tenantId: tenant.id, name: 'Double', kind: 'DOUBLE', capacity: 2 },
  }).catch(async () => {
    const existing = await prisma.roomType.findFirst({ where: { tenantId: tenant.id } });
    if (!existing) throw new Error('room type missing');
    return existing;
  });

  const rentPlan = await prisma.rentPlan.create({
    data: {
      tenantId: tenant.id,
      name: 'Standard',
      rentPaise: 1_200_000,
      depositPaise: 1_200_000,
      cycle: 'MONTHLY',
    },
  }).catch(async () => {
    const existing = await prisma.rentPlan.findFirst({ where: { tenantId: tenant.id } });
    if (!existing) throw new Error('rent plan missing');
    return existing;
  });

  let occupiedBedId: string | undefined;
  let vacantBeds = 0;
  let occupiedBeds = 0;

  for (const floorNum of [1, 2, 3, 4]) {
    let floor = await prisma.floor.findFirst({
      where: { tenantId: tenant.id, buildingId: building.id, number: floorNum },
    });
    if (!floor) {
      floor = await prisma.floor.create({
        data: {
          tenantId: tenant.id,
          buildingId: building.id,
          name: `Floor ${floorNum}`,
          number: floorNum,
          displayOrder: floorNum,
          status: 'ACTIVE',
        },
      });
    }

    for (const roomOffset of [1, 2]) {
      const number = `${floorNum}0${roomOffset}`;
      const room = await prisma.room.upsert({
        where: {
          tenantId_floorId_number: { tenantId: tenant.id, floorId: floor.id, number },
        },
        create: {
          tenantId: tenant.id,
          floorId: floor.id,
          roomTypeId: roomType.id,
          number,
          roomKind: 'DOUBLE',
          capacity: 2,
          monthlyRentPaise: 1_200_000,
          securityDepositPaise: 1_200_000,
          status: 'ACTIVE',
        },
        update: {
          capacity: 2,
          roomKind: 'DOUBLE',
          monthlyRentPaise: 1_200_000,
          securityDepositPaise: 1_200_000,
        },
      });

      for (const label of ['A', 'B']) {
        const status: BedStatus =
          floorNum === 4 && roomOffset === 1 && label === 'A' ? BedStatus.OCCUPIED : BedStatus.AVAILABLE;
        const bed = await prisma.bed.upsert({
          where: {
            tenantId_roomId_label: { tenantId: tenant.id, roomId: room.id, label },
          },
          create: {
            tenantId: tenant.id,
            roomId: room.id,
            label,
            bedNumber: label,
            status,
          },
          update: { status, bedNumber: label },
        });
        if (status === BedStatus.OCCUPIED) {
          occupiedBedId = bed.id;
          occupiedBeds += 1;
        } else {
          vacantBeds += 1;
        }
      }
    }
  }

  const residentUser = await prisma.user.upsert({
    where: { mobile: opts.residentMobile },
    create: {
      mobile: opts.residentMobile,
      email: `resident1@${opts.slug}.example`,
      passwordHash: await argon2.hash('Password123!'),
      status: 'ACTIVE',
    },
    update: {
      email: `resident1@${opts.slug}.example`,
      passwordHash: await argon2.hash('Password123!'),
    },
  });

  const resident = await prisma.resident.upsert({
    where: { tenantId_mobile: { tenantId: tenant.id, mobile: opts.residentMobile } },
    create: {
      tenantId: tenant.id,
      userId: residentUser.id,
      mobile: opts.residentMobile,
      lifecycleStatus: ResidentLifecycleStatus.ACTIVE,
      expectedCheckIn: new Date('2026-01-01'),
    },
    update: { userId: residentUser.id, lifecycleStatus: ResidentLifecycleStatus.ACTIVE },
  });

  await prisma.tenantMembership.upsert({
    where: { tenantId_userId: { tenantId: tenant.id, userId: residentUser.id } },
    create: { tenantId: tenant.id, userId: residentUser.id, role: RoleCode.RESIDENT },
    update: { role: RoleCode.RESIDENT },
  });

  await prisma.residentProfile.upsert({
    where: { residentId: resident.id },
    create: {
      tenantId: tenant.id,
      residentId: resident.id,
      fullName: 'Demo Resident One',
      gender: 'MALE',
      email: `resident1@${opts.slug}.example`,
    },
    update: { fullName: 'Demo Resident One' },
  });

  await prisma.emergencyContact.createMany({
    data: [
      {
        tenantId: tenant.id,
        residentId: resident.id,
        name: 'Demo Guardian',
        phone: '+910000000099',
        relationship: 'Parent',
      },
    ],
    skipDuplicates: true,
  });

  const invited = await prisma.resident.upsert({
    where: { tenantId_mobile: { tenantId: tenant.id, mobile: opts.otherResidentMobile } },
    create: {
      tenantId: tenant.id,
      mobile: opts.otherResidentMobile,
      lifecycleStatus: ResidentLifecycleStatus.INVITED,
      expectedCheckIn: new Date('2026-10-01'),
    },
    update: {},
  });
  void invited;

  if (occupiedBedId) {
    const stay =
      (await prisma.stay.findFirst({
        where: { tenantId: tenant.id, residentId: resident.id },
      })) ??
      (await prisma.stay.create({
        data: {
          tenantId: tenant.id,
          residentId: resident.id,
          propertyId: property.id,
          bedId: occupiedBedId,
          rentPlanId: rentPlan.id,
          status: StayStatus.ACTIVE,
          checkInDate: new Date('2026-01-01'),
          expectedCheckout: new Date('2026-12-31'),
          rentPaise: 1_200_000,
          depositPaise: 1_200_000,
        },
      }));

    await prisma.allocation.create({
      data: {
        tenantId: tenant.id,
        stayId: stay.id,
        bedId: occupiedBedId,
        startsAt: new Date('2026-01-01'),
      },
    }).catch(() => undefined);

    await prisma.deposit.create({
      data: {
        tenantId: tenant.id,
        stayId: stay.id,
        amountPaise: 1_200_000,
        heldPaise: 1_200_000,
      },
    }).catch(() => undefined);

    const invoice = await prisma.invoice.upsert({
      where: { tenantId_number: { tenantId: tenant.id, number: 'INV-DEMO-001' } },
      create: {
        tenantId: tenant.id,
        stayId: stay.id,
        number: 'INV-DEMO-001',
        status: InvoiceStatus.PAID,
        dueDate: new Date('2026-09-01'),
        totalPaise: 1_200_000,
        paidPaise: 1_200_000,
      },
      update: {},
    });

    await prisma.invoiceItem.createMany({
      data: [
        {
          tenantId: tenant.id,
          invoiceId: invoice.id,
          description: 'September rent (demo)',
          amountPaise: 1_200_000,
          kind: 'RENT',
        },
      ],
      skipDuplicates: true,
    });

    const payment = await prisma.payment.create({
      data: {
        tenantId: tenant.id,
        invoiceId: invoice.id,
        amountPaise: 1_200_000,
        status: PaymentStatus.SUCCESS,
        method: 'UPI',
        provider: PaymentProvider.STUB,
      },
    }).catch(async () => {
      const existing = await prisma.payment.findFirst({ where: { tenantId: tenant.id } });
      if (!existing) throw new Error('payment missing');
      return existing;
    });

    await prisma.receipt.upsert({
      where: { tenantId_number: { tenantId: tenant.id, number: 'RCPT-DEMO-001' } },
      create: {
        tenantId: tenant.id,
        invoiceId: invoice.id,
        paymentId: payment.id,
        number: 'RCPT-DEMO-001',
        amountPaise: 1_200_000,
        paymentDate: new Date(),
        method: 'UPI',
      },
      update: {},
    });
  }

  await prisma.complaint.create({
    data: {
      tenantId: tenant.id,
      residentId: resident.id,
      category: 'wifi',
      title: 'WiFi slow on floor 4 (demo)',
      description: 'Synthetic demo complaint. Not a real resident report.',
      status: ComplaintStatus.OPEN,
    },
  }).catch(() => undefined);

  await prisma.notice.create({
    data: {
      tenantId: tenant.id,
      title: 'Demo rent cycle reminder',
      body: 'This is synthetic notice content for local development.',
      category: 'rent',
    },
  }).catch(() => undefined);

  return { tenant, vacantBeds, occupiedBeds, ownerEmail: opts.owner.email };
}

async function main() {
  await seedRoles();

  const adminHash = await argon2.hash('Password123!');
  const admin = await upsertStaffUser({
    mobile: '+910000000001',
    email: 'admin@apnaspace.example',
    passwordHash: adminHash,
  });
  await prisma.user.update({
    where: { id: admin.id },
    data: { isPlatformSuperAdmin: true },
  });
  const platformRole = await prisma.role.findUniqueOrThrow({
    where: { code: RoleCode.PLATFORM_SUPER_ADMIN },
  });
  await prisma.userRole.deleteMany({ where: { userId: admin.id, tenantId: null } });
  await prisma.userRole.create({
    data: { userId: admin.id, roleId: platformRole.id },
  });

  const a = await seedTenant({
    slug: 'demo-pg-alpha',
    name: 'Demo PG Alpha',
    city: 'Hyderabad',
    domains: ['demo-a.localhost', 'demo-a.apnaspace.com'],
    owner: { mobile: '+910000000010', email: 'owner@demo-a.example', name: 'Demo Owner A' },
    manager: { mobile: '+910000000011', email: 'manager@demo-a.example' },
    residentMobile: '+910000000012',
    otherResidentMobile: '+910000000013',
  });

  const b = await seedTenant({
    slug: 'demo-pg-beta',
    name: 'Demo PG Beta',
    city: 'Bengaluru',
    domains: ['demo-b.localhost', 'demo-b.apnaspace.com'],
    owner: { mobile: '+910000000020', email: 'owner@demo-b.example', name: 'Demo Owner B' },
    manager: { mobile: '+910000000021', email: 'manager@demo-b.example' },
    residentMobile: '+910000000022',
    otherResidentMobile: '+910000000023',
  });

  await seedSubscriptionPlans();

  console.log('Seed complete (synthetic generic demo data only — not a real customer).');
  console.log(`Tenant A: ${a.tenant.slug} owner=${a.ownerEmail}`);
  console.log(`Tenant B: ${b.tenant.slug} owner=${b.ownerEmail}`);
  console.log('Password for staff/admin: Password123!');
  console.log('Real PGs must be created by PLATFORM_SUPER_ADMIN later — never hard-coded.');
}

async function seedSubscriptionPlans() {
  const plans = [
    {
      slug: 'starter',
      name: 'Starter',
      description: 'Ideal for small single-building PGs starting digital operations.',
      monthlyPricePaise: 499900,
      yearlyPricePaise: 4999000,
      currency: 'INR',
      displayOrder: 1,
      trialDays: 14,
      entitlements: [
        { featureKey: 'MAX_PROPERTIES', valueType: 'INTEGER' as const, intValue: 1 },
        { featureKey: 'MAX_BUILDINGS', valueType: 'INTEGER' as const, intValue: 1 },
        { featureKey: 'MAX_ROOMS', valueType: 'INTEGER' as const, intValue: 30 },
        { featureKey: 'MAX_BEDS', valueType: 'INTEGER' as const, intValue: 100 },
        { featureKey: 'MAX_RESIDENTS', valueType: 'INTEGER' as const, intValue: 100 },
        { featureKey: 'MAX_STAFF', valueType: 'INTEGER' as const, intValue: 2 },
        { featureKey: 'MAX_MANAGERS', valueType: 'INTEGER' as const, intValue: 1 },
        { featureKey: 'PUBLIC_PG_DISCOVERY', valueType: 'BOOLEAN' as const, boolValue: true },
        { featureKey: 'CUSTOM_PG_URL', valueType: 'BOOLEAN' as const, boolValue: false },
        { featureKey: 'ADVANCED_ANALYTICS', valueType: 'BOOLEAN' as const, boolValue: false },
        { featureKey: 'WHATSAPP_NOTIFICATIONS', valueType: 'BOOLEAN' as const, boolValue: true },
        { featureKey: 'SMS_NOTIFICATIONS', valueType: 'BOOLEAN' as const, boolValue: true },
        { featureKey: 'EMAIL_NOTIFICATIONS', valueType: 'BOOLEAN' as const, boolValue: true },
        { featureKey: 'KYC', valueType: 'BOOLEAN' as const, boolValue: true },
        { featureKey: 'ONLINE_PAYMENTS', valueType: 'BOOLEAN' as const, boolValue: true },
        { featureKey: 'EXPORT_REPORTS', valueType: 'BOOLEAN' as const, boolValue: false },
      ],
    },
    {
      slug: 'growth',
      name: 'Growth',
      description: 'Designed for scaling multi-property PG businesses.',
      monthlyPricePaise: 999900,
      yearlyPricePaise: 9999000,
      currency: 'INR',
      displayOrder: 2,
      trialDays: 14,
      entitlements: [
        { featureKey: 'MAX_PROPERTIES', valueType: 'INTEGER' as const, intValue: 3 },
        { featureKey: 'MAX_BUILDINGS', valueType: 'INTEGER' as const, intValue: 5 },
        { featureKey: 'MAX_ROOMS', valueType: 'INTEGER' as const, intValue: 100 },
        { featureKey: 'MAX_BEDS', valueType: 'INTEGER' as const, intValue: 300 },
        { featureKey: 'MAX_RESIDENTS', valueType: 'INTEGER' as const, intValue: 300 },
        { featureKey: 'MAX_STAFF', valueType: 'INTEGER' as const, intValue: 5 },
        { featureKey: 'MAX_MANAGERS', valueType: 'INTEGER' as const, intValue: 3 },
        { featureKey: 'PUBLIC_PG_DISCOVERY', valueType: 'BOOLEAN' as const, boolValue: true },
        { featureKey: 'CUSTOM_PG_URL', valueType: 'BOOLEAN' as const, boolValue: false },
        { featureKey: 'ADVANCED_ANALYTICS', valueType: 'BOOLEAN' as const, boolValue: true },
        { featureKey: 'WHATSAPP_NOTIFICATIONS', valueType: 'BOOLEAN' as const, boolValue: true },
        { featureKey: 'SMS_NOTIFICATIONS', valueType: 'BOOLEAN' as const, boolValue: true },
        { featureKey: 'EMAIL_NOTIFICATIONS', valueType: 'BOOLEAN' as const, boolValue: true },
        { featureKey: 'KYC', valueType: 'BOOLEAN' as const, boolValue: true },
        { featureKey: 'ONLINE_PAYMENTS', valueType: 'BOOLEAN' as const, boolValue: true },
        { featureKey: 'EXPORT_REPORTS', valueType: 'BOOLEAN' as const, boolValue: true },
      ],
    },
    {
      slug: 'professional',
      name: 'Professional',
      description: 'High-volume hostel and coliving operators requiring extensive automation.',
      monthlyPricePaise: 1999900,
      yearlyPricePaise: 19999000,
      currency: 'INR',
      displayOrder: 3,
      trialDays: 14,
      entitlements: [
        { featureKey: 'MAX_PROPERTIES', valueType: 'INTEGER' as const, intValue: 10 },
        { featureKey: 'MAX_BUILDINGS', valueType: 'INTEGER' as const, intValue: 20 },
        { featureKey: 'MAX_ROOMS', valueType: 'INTEGER' as const, intValue: 400 },
        { featureKey: 'MAX_BEDS', valueType: 'INTEGER' as const, intValue: 1000 },
        { featureKey: 'MAX_RESIDENTS', valueType: 'INTEGER' as const, intValue: 1000 },
        { featureKey: 'MAX_STAFF', valueType: 'INTEGER' as const, intValue: 20 },
        { featureKey: 'MAX_MANAGERS', valueType: 'INTEGER' as const, intValue: 10 },
        { featureKey: 'PUBLIC_PG_DISCOVERY', valueType: 'BOOLEAN' as const, boolValue: true },
        { featureKey: 'CUSTOM_PG_URL', valueType: 'BOOLEAN' as const, boolValue: true },
        { featureKey: 'ADVANCED_ANALYTICS', valueType: 'BOOLEAN' as const, boolValue: true },
        { featureKey: 'WHATSAPP_NOTIFICATIONS', valueType: 'BOOLEAN' as const, boolValue: true },
        { featureKey: 'SMS_NOTIFICATIONS', valueType: 'BOOLEAN' as const, boolValue: true },
        { featureKey: 'EMAIL_NOTIFICATIONS', valueType: 'BOOLEAN' as const, boolValue: true },
        { featureKey: 'KYC', valueType: 'BOOLEAN' as const, boolValue: true },
        { featureKey: 'ONLINE_PAYMENTS', valueType: 'BOOLEAN' as const, boolValue: true },
        { featureKey: 'EXPORT_REPORTS', valueType: 'BOOLEAN' as const, boolValue: true },
      ],
    },
    {
      slug: 'enterprise',
      name: 'Enterprise',
      description: 'Large enterprise chains and institutional coliving brands.',
      monthlyPricePaise: 4999900,
      yearlyPricePaise: 49999000,
      currency: 'INR',
      displayOrder: 4,
      trialDays: 30,
      entitlements: [
        { featureKey: 'MAX_PROPERTIES', valueType: 'INTEGER' as const, intValue: 50 },
        { featureKey: 'MAX_BUILDINGS', valueType: 'INTEGER' as const, intValue: 100 },
        { featureKey: 'MAX_ROOMS', valueType: 'INTEGER' as const, intValue: 2000 },
        { featureKey: 'MAX_BEDS', valueType: 'INTEGER' as const, intValue: 5000 },
        { featureKey: 'MAX_RESIDENTS', valueType: 'INTEGER' as const, intValue: 5000 },
        { featureKey: 'MAX_STAFF', valueType: 'INTEGER' as const, intValue: 100 },
        { featureKey: 'MAX_MANAGERS', valueType: 'INTEGER' as const, intValue: 50 },
        { featureKey: 'PUBLIC_PG_DISCOVERY', valueType: 'BOOLEAN' as const, boolValue: true },
        { featureKey: 'CUSTOM_PG_URL', valueType: 'BOOLEAN' as const, boolValue: true },
        { featureKey: 'ADVANCED_ANALYTICS', valueType: 'BOOLEAN' as const, boolValue: true },
        { featureKey: 'WHATSAPP_NOTIFICATIONS', valueType: 'BOOLEAN' as const, boolValue: true },
        { featureKey: 'SMS_NOTIFICATIONS', valueType: 'BOOLEAN' as const, boolValue: true },
        { featureKey: 'EMAIL_NOTIFICATIONS', valueType: 'BOOLEAN' as const, boolValue: true },
        { featureKey: 'KYC', valueType: 'BOOLEAN' as const, boolValue: true },
        { featureKey: 'ONLINE_PAYMENTS', valueType: 'BOOLEAN' as const, boolValue: true },
        { featureKey: 'EXPORT_REPORTS', valueType: 'BOOLEAN' as const, boolValue: true },
      ],
    },
  ];

  for (const p of plans) {
    const plan = await (prisma as any).subscriptionPlan.upsert({
      where: { slug: p.slug },
      create: {
        slug: p.slug,
        name: p.name,
        description: p.description,
        monthlyPricePaise: p.monthlyPricePaise,
        yearlyPricePaise: p.yearlyPricePaise,
        currency: p.currency,
        displayOrder: p.displayOrder,
        trialDays: p.trialDays,
        active: true,
      },
      update: {
        name: p.name,
        description: p.description,
        monthlyPricePaise: p.monthlyPricePaise,
        yearlyPricePaise: p.yearlyPricePaise,
        currency: p.currency,
        displayOrder: p.displayOrder,
        trialDays: p.trialDays,
        active: true,
      },
    });

    for (const ent of p.entitlements) {
      await (prisma as any).planEntitlement.upsert({
        where: {
          planId_featureKey: {
            planId: plan.id,
            featureKey: ent.featureKey,
          },
        },
        create: {
          planId: plan.id,
          featureKey: ent.featureKey,
          valueType: ent.valueType,
          intValue: ent.intValue,
          boolValue: ent.boolValue,
        },
        update: {
          valueType: ent.valueType,
          intValue: ent.intValue,
          boolValue: ent.boolValue,
        },
      });
    }
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
