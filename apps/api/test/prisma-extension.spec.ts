import { createBasePrismaClient, withTenantScope } from '@apnaspace/database';
import { TenantContext } from '../src/tenant/tenant-context';

describe('prisma tenant extension', () => {
  const raw = createBasePrismaClient();

  afterAll(async () => {
    await raw.$disconnect();
  });

  it('throws when a tenant-scoped query has no ALS context', async () => {
    const db = withTenantScope(raw, () => TenantContext.get());
    await expect(db.resident.findMany({ take: 1 })).rejects.toThrow('TENANT_CONTEXT_MISSING');
  });

  it('cannot read Tenant B residents from Tenant A context', async () => {
    const a = await raw.tenant.findUniqueOrThrow({ where: { slug: 'demo-pg-alpha' } });
    const b = await raw.tenant.findUniqueOrThrow({ where: { slug: 'demo-pg-beta' } });
    const bResident = await raw.resident.findFirstOrThrow({ where: { tenantId: b.id } });
    let tenantId = a.id;
    const db = withTenantScope(raw, () => ({ tenantId }));
    const found = await db.resident.findFirst({ where: { id: bResident.id } });
    expect(found).toBeNull();
    tenantId = b.id;
    const foundB = await db.resident.findFirst({ where: { id: bResident.id } });
    expect(foundB?.id).toBe(bResident.id);
  });
});
