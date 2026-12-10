import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { CreatePlatformCityInput, UpdatePlatformCityInput } from '@apnaspace/validation';
import { PrismaService } from '../prisma/prisma.service';

function slugifyCity(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

@Injectable()
export class PlatformCitiesService {
  constructor(private readonly prisma: PrismaService) {}

  async listPublic() {
    const cities = await this.prisma.raw.platformCity.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });

    const counts = await this.prisma.raw.tenantPublicProfile.groupBy({
      by: ['city'],
      where: {
        visibility: 'PUBLIC',
        city: { not: null },
        tenant: { status: 'ACTIVE' },
      },
      _count: { _all: true },
    });

    const countByCity = new Map<string, number>();
    for (const row of counts) {
      if (!row.city) continue;
      countByCity.set(row.city.toLowerCase(), row._count._all);
    }

    const items = cities.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      state: c.state,
      pgCount: countByCity.get(c.name.toLowerCase()) ?? 0,
    }));

    return { items, total: items.length };
  }

  async listAll(includeInactive = true) {
    const cities = await this.prisma.raw.platformCity.findMany({
      where: includeInactive ? {} : { active: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
    return { items: cities, total: cities.length };
  }

  async requireCanonicalCityName(city: string): Promise<string> {
    const trimmed = city?.trim();
    if (!trimmed) {
      throw new BadRequestException('City is required — select from the platform city list');
    }
    const row = await this.prisma.raw.platformCity.findFirst({
      where: {
        active: true,
        name: { equals: trimmed, mode: 'insensitive' },
      },
    });
    if (!row) {
      throw new BadRequestException(
        'Invalid city. Choose a city from the dropdown (managed by Platform Admin).',
      );
    }
    return row.name;
  }

  async optionalCanonicalCity(city?: string | null): Promise<string | null | undefined> {
    if (city === undefined) return undefined;
    if (city === null || city === '') return null;
    return this.requireCanonicalCityName(city);
  }

  async create(input: CreatePlatformCityInput) {
    const name = input.name.trim();
    const slug = slugifyCity(name);
    if (!slug) throw new BadRequestException('Invalid city name');

    try {
      const created = await this.prisma.raw.platformCity.create({
        data: {
          name,
          slug,
          state: input.state?.trim() || null,
          country: input.country ?? 'IN',
          sortOrder: input.sortOrder ?? 0,
          active: input.active ?? true,
        },
      });
      return { success: true, data: created };
    } catch {
      throw new ConflictException('City name or slug already exists');
    }
  }

  async update(id: string, input: UpdatePlatformCityInput) {
    const existing = await this.prisma.raw.platformCity.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('City not found');

    let slug = existing.slug;
    let name = existing.name;
    if (input.name) {
      name = input.name.trim();
      slug = slugifyCity(name);
    }

    try {
      const updated = await this.prisma.raw.platformCity.update({
        where: { id },
        data: {
          ...(input.name ? { name, slug } : {}),
          ...(input.state !== undefined ? { state: input.state } : {}),
          ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
          ...(input.active !== undefined ? { active: input.active } : {}),
        },
      });
      return { success: true, data: updated };
    } catch {
      throw new ConflictException('City name conflicts with an existing entry');
    }
  }
}