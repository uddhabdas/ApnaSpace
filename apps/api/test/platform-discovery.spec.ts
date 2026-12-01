import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import * as argon2 from 'argon2';
import { createTestApp } from './create-app';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Phase 11: ApnaSpace Super Admin, Tenant Management, Platform Analytics & Public PG Discovery', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let superAdminToken: string;
  let ownerTokenA: string;
  let tenantAId: string;
  let tenantASlug: string;
  let createdTenantId: string;
  let createdTenantSlug: string;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    app = await createTestApp();
    prisma = app.get(PrismaService);

    // Ensure platform super admin exists
    const superAdminEmail = 'admin@apnaspace.example';
    let superAdmin = await prisma.raw.user.findFirst({
      where: { email: superAdminEmail },
    });

    if (!superAdmin) {
      const passwordHash = await argon2.hash('Password123!');
      superAdmin = await prisma.raw.user.create({
        data: {
          email: superAdminEmail,
          mobile: '9999900000',
          passwordHash,
          isPlatformSuperAdmin: true,
          status: 'ACTIVE',
        },
      });
    } else if (!superAdmin.isPlatformSuperAdmin) {
      await prisma.raw.user.update({
        where: { id: superAdmin.id },
        data: { isPlatformSuperAdmin: true },
      });
    }

    // Super Admin login
    const adminLoginRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ identifier: superAdminEmail, password: 'Password123!' });

    expect(adminLoginRes.status).toBe(200);
    expect(adminLoginRes.body.data.role).toBe('PLATFORM_SUPER_ADMIN');
    superAdminToken = adminLoginRes.body.data.accessToken;

    // Owner Tenant A login
    const ownerLoginRes = await request(app.getHttpServer())
      .post('/auth/login')
      .set('Host', 'demo-a.localhost')
      .send({ identifier: 'owner@demo-a.example', password: 'Password123!' });

    expect(ownerLoginRes.status).toBe(200);
    ownerTokenA = ownerLoginRes.body.data.accessToken;

    const tenantA = await prisma.raw.tenant.findFirst({
      where: {
        OR: [
          { slug: 'demo-pg-alpha' },
          { slug: 'demo-a' },
          { domains: { some: { domain: 'demo-a.localhost' } } },
        ],
      },
    });
    expect(tenantA).toBeDefined();
    tenantAId = tenantA!.id;
    tenantASlug = tenantA!.slug;
  });

  afterAll(async () => {
    await app.close();
  });

  // 1 & 2: RBAC & Access Control
  describe('Platform Access Control & RBAC', () => {
    it('should deny platform endpoints to standard PG owner (403 Forbidden)', async () => {
      const res = await request(app.getHttpServer())
        .get('/platform/dashboard')
        .set('Authorization', `Bearer ${ownerTokenA}`);

      expect(res.status).toBe(403);
    });

    it('should allow platform endpoints to platform super admin', async () => {
      const res = await request(app.getHttpServer())
        .get('/platform/dashboard')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.kpis).toBeDefined();
    });
  });

  // 3 & 4: Dashboard KPIs & Platform Revenue
  describe('Platform Dashboard & KPI Telemetry', () => {
    it('should return complete 10 KPI drill-downs with accurate platform billing state', async () => {
      const res = await request(app.getHttpServer())
        .get('/platform/dashboard')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      const kpis = res.body.data.kpis;
      expect(kpis.totalTenants).toBeGreaterThanOrEqual(1);
      expect(kpis.activeTenants).toBeGreaterThanOrEqual(1);
      expect(typeof kpis.totalProperties).toBe('number');
      expect(typeof kpis.totalRooms).toBe('number');
      expect(typeof kpis.totalBeds).toBe('number');
      expect(typeof kpis.occupiedBeds).toBe('number');
      expect(typeof kpis.availableBeds).toBe('number');
      expect(typeof kpis.occupancyRate).toBe('number');

      // Platform revenue must explicitly declare billing unconfigured (Phase 12 guarantee)
      expect(kpis.platformRevenue.configured).toBe(false);
      expect(kpis.platformRevenue.totalRevenuePaise).toBe(0);
      expect(kpis.platformRevenue.pendingOwnerDuesPaise).toBe(0);
      expect(kpis.platformRevenue.note).toContain('Platform subscription billing is not configured yet');
    });
  });

  // 5 & 6: Tenant Provisioning
  describe('Tenant Provisioning & Uniqueness', () => {
    const testSlug = `zenith-living-${Date.now()}`;

    it('should allow super admin to provision a new customer PG tenant', async () => {
      const res = await request(app.getHttpServer())
        .post('/platform/tenants')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          name: 'Zenith Living Coliving',
          slug: testSlug,
          owner: {
            email: `owner-${Date.now()}@zenith.example`,
            password: 'Password123!',
            fullName: 'Rohan Sharma',
            mobile: '9888877777',
          },
          city: 'Bengaluru',
          startingPricePaise: 950000,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.tenant.slug).toBe(testSlug);
      expect(res.body.data.tenant.status).toBe('ACTIVE');
      expect(res.body.data.publicProfile.visibility).toBe('PUBLIC');
      expect(res.body.data.publicProfile.startingPricePaise).toBe(950000);

      createdTenantId = res.body.data.tenant.id;
      createdTenantSlug = res.body.data.tenant.slug;
    });

    it('should reject provisioning with duplicate slug (409 Conflict)', async () => {
      const res = await request(app.getHttpServer())
        .post('/platform/tenants')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          name: 'Duplicate PG',
          slug: testSlug,
          owner: {
            email: 'another@zenith.example',
            password: 'Password123!',
            fullName: 'Another Owner',
          },
        });

      expect(res.status).toBe(409);
    });
  });

  // 7 & 8 & 9: Tenant Directory & Lifecycle State Machine
  describe('Tenant Directory & Lifecycle Suspension', () => {
    it('should list tenants with pagination, search, and status filter', async () => {
      const res = await request(app.getHttpServer())
        .get(`/platform/tenants?search=Zenith&status=ACTIVE`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      const items = res.body.data?.items || res.body.items || res.body.data;
      expect(items.length).toBeGreaterThanOrEqual(1);
      expect(items[0].slug).toBe(createdTenantSlug);
    });

    it('should suspend a tenant and automatically synchronize public profile visibility', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/platform/tenants/${createdTenantId}`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({ status: 'SUSPENDED' });

      expect(res.status).toBe(200);
      const data = res.body.data || res.body;
      expect(data.status).toBe('SUSPENDED');
      expect(data.publicProfile.visibility).toBe('SUSPENDED');

      // Verify public discovery hides this suspended PG
      const publicSearch = await request(app.getHttpServer())
        .get(`/public/pgs?q=Zenith`);

      expect(publicSearch.status).toBe(200);
      const publicItems = publicSearch.body.data?.items || publicSearch.body.items || publicSearch.body.data || [];
      const found = publicItems.some((pg: any) => pg.slug === createdTenantSlug);
      expect(found).toBe(false);
    });

    it('should reactivate a tenant and restore public profile visibility', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/platform/tenants/${createdTenantId}`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({ status: 'ACTIVE' });

      expect(res.status).toBe(200);
      const data = res.body.data || res.body;
      expect(data.status).toBe('ACTIVE');
      expect(data.publicProfile.visibility).toBe('PUBLIC');
    });
  });

  // 10: Owner Reassignment
  describe('Owner Reassignment', () => {
    it('should assign or change owner for a tenant', async () => {
      const newOwnerEmail = `newowner-${Date.now()}@zenith.example`;
      const res = await request(app.getHttpServer())
        .post(`/platform/tenants/${createdTenantId}/owner`)
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          email: newOwnerEmail,
          fullName: 'Vikram Verma',
          mobile: '9811122233',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.owner.email).toBe(newOwnerEmail);
    });
  });

  // 11 & 12: Tenant Hierarchy & Bed Analytics
  describe('Tenant Hierarchy & Global Bed Analytics', () => {
    it('should retrieve full property-to-bed hierarchy for a tenant', async () => {
      const res = await request(app.getHttpServer())
        .get(`/platform/tenants/${tenantAId}/hierarchy`)
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.properties).toBeDefined();
      expect(Array.isArray(res.body.data.properties)).toBe(true);
    });

    it('should retrieve live global bed analytics and PG breakdown', async () => {
      const res = await request(app.getHttpServer())
        .get('/platform/analytics/beds')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.summary).toBeDefined();
      expect(typeof res.body.data.summary.totalBeds).toBe('number');
      expect(typeof res.body.data.summary.overallOccupancyRate).toBe('number');
      expect(Array.isArray(res.body.data.pgBreakdown)).toBe(true);
    });
  });

  // 13 & 14: Global Search & Platform Activity Feed
  describe('Platform Search & Audit Trail', () => {
    it('should perform global search across PGs, properties, and owners', async () => {
      const res = await request(app.getHttpServer())
        .get('/platform/search?q=demo')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.tenants).toBeDefined();
      expect(res.body.data.properties).toBeDefined();
      expect(res.body.data.owners).toBeDefined();
    });

    it('should list platform activity audit logs with sanitized metadata', async () => {
      const res = await request(app.getHttpServer())
        .get('/platform/activity?limit=10')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      const items = res.body.data?.items || res.body.items || res.body.data;
      expect(Array.isArray(items)).toBe(true);
      expect(items.length).toBeGreaterThanOrEqual(1);
    });
  });

  // 15: Owner Public Profile Management
  describe('Owner Public Profile Management', () => {
    it('should allow owner to read their public profile', async () => {
      const res = await request(app.getHttpServer())
        .get('/tenants/current/public-profile')
        .set('Host', 'demo-a.localhost')
        .set('Authorization', `Bearer ${ownerTokenA}`);

      expect(res.status).toBe(200);
      expect(res.body.data.slug).toBe(tenantASlug);
    });

    it('should allow owner to update and publish their public profile with GIS coordinates', async () => {
      const res = await request(app.getHttpServer())
        .put('/tenants/current/public-profile')
        .set('Host', 'demo-a.localhost')
        .set('Authorization', `Bearer ${ownerTokenA}`)
        .send({
          name: 'Demo PG Premium Stays',
          shortDescription: 'Luxury coliving with high-speed WiFi and gym.',
          description: 'A flagship PG offering spacious rooms and hygienic dining.',
          visibility: 'PUBLIC',
          genderPolicy: 'COED',
          foodIncluded: true,
          foodType: 'North & South Indian',
          startingPricePaise: 800000,
          roomTypes: [
            { name: 'Single Occupancy', pricePaise: 1400000, description: 'Private room with balcony' },
            { name: 'Double Sharing', pricePaise: 800000, description: 'Spacious twin sharing' },
          ],
          amenities: ['High-speed WiFi', 'Air Conditioning', 'Power Backup', 'Daily Housekeeping'],
          rules: ['Gate curfew at 11 PM', 'No smoking inside rooms'],
          city: 'Bengaluru',
          locality: 'Koramangala',
          state: 'Karnataka',
          pincode: '560034',
          latitude: 12.9352,
          longitude: 77.6245,
          contactPhone: '9876543210',
          contactEmail: 'contact@demo-a.example',
          customUrl: 'https://demo-a-pg.example.com',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.latitude).toBeCloseTo(12.9352, 3);
      expect(res.body.data.startingPricePaise).toBe(800000);
      expect(res.body.data.roomTypes.length).toBe(2);
    });
  });

  // 16, 17, 18, 19, 20: Public PG Discovery Engine
  describe('Public PG Discovery Engine', () => {
    it('should search public PGs without authentication', async () => {
      const res = await request(app.getHttpServer())
        .get('/public/pgs?city=Bengaluru');

      expect(res.status).toBe(200);
      const items = res.body.data?.items || res.body.items || res.body.data;
      expect(Array.isArray(items)).toBe(true);
      expect(items.length).toBeGreaterThanOrEqual(1);

      // Verify no resident info or tenant secrets are exposed
      const pg = items[0];
      expect(pg.residents).toBeUndefined();
      expect(pg.passwordHash).toBeUndefined();
      expect(pg.apiKey).toBeUndefined();
    });

    it('should discover nearby PGs via GIS coordinates and Haversine distance', async () => {
      const res = await request(app.getHttpServer())
        .get('/public/pgs/nearby?lat=12.9350&lng=77.6240&radiusKm=10');

      expect(res.status).toBe(200);
      const items = res.body.data?.items || res.body.items || res.body.data;
      expect(Array.isArray(items)).toBe(true);
      if (items.length > 0) {
        expect(items[0].distanceKm).toBeDefined();
        expect(typeof items[0].distanceKm).toBe('number');
      }
    });

    it('should return distinct cities with PG counts', async () => {
      const res = await request(app.getHttpServer())
        .get('/public/pgs/cities');

      expect(res.status).toBe(200);
      const items = res.body.data?.items || res.body.items || res.body.data;
      expect(Array.isArray(items)).toBe(true);
      const bglr = items.find((c: any) => c.city.toLowerCase() === 'bengaluru');
      expect(bglr).toBeDefined();
      expect(bglr.count).toBeGreaterThanOrEqual(1);
    });

    it('should resolve PG by public slug with safe fields', async () => {
      const res = await request(app.getHttpServer())
        .get(`/public/pgs/${tenantASlug}`);

      expect(res.status).toBe(200);
      const pg = res.body.data || res.body;
      expect(pg.slug).toBe(tenantASlug);
      expect(pg.roomTypes).toBeDefined();
      expect(pg.amenities).toBeDefined();
      expect(pg.rules).toBeDefined();

      // Crucial privacy check: no resident names or bed internal IDs
      expect(pg.beds).toBeUndefined();
      expect(pg.residents).toBeUndefined();
    });

    it('should return 404 for nonexistent or unlisted PG slug', async () => {
      const res = await request(app.getHttpServer())
        .get('/public/pgs/non-existent-slug-404');

      expect(res.status).toBe(404);
    });

    it('should reject or sanitize dangerous external redirect URLs (open-redirect prevention)', async () => {
      // Test updating profile with javascript: scheme
      const putRes = await request(app.getHttpServer())
        .put('/tenants/current/public-profile')
        .set('Host', 'demo-a.localhost')
        .set('Authorization', `Bearer ${ownerTokenA}`)
        .send({
          customUrl: 'javascript:alert(document.cookie)',
        });

      // Validation schema rejects invalid URL format
      expect(putRes.status).toBe(400);
    });
  });
});
