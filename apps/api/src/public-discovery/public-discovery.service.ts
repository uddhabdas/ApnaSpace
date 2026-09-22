import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PublicDiscoveryQuery } from '@apnaspace/validation';

export interface PublicPgCard {
  id: string;
  slug: string;
  name: string;
  shortDescription: string | null;
  coverImageUrl: string | null;
  logoUrl: string | null;
  city: string | null;
  locality: string | null;
  address: string | null;
  startingPricePaise: number | null;
  genderPolicy: string | null;
  foodIncluded: boolean;
  foodType: string | null;
  roomTypes: string[];
  amenities: string[];
  distanceKm?: number;
  customUrl: string | null;
}

function haversineDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

@Injectable()
export class PublicDiscoveryService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Search and filter public PGs
   */
  async searchPgs(query: PublicDiscoveryQuery) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 12;
    const skip = (page - 1) * limit;

    const baseWhere: any = {
      visibility: 'PUBLIC',
      tenant: { status: 'ACTIVE' },
      ...(query.city ? { city: { contains: query.city, mode: 'insensitive' } } : {}),
      ...(query.locality ? { locality: { contains: query.locality, mode: 'insensitive' } } : {}),
      ...(query.genderPolicy && query.genderPolicy !== 'ALL' ? { genderPolicy: query.genderPolicy } : {}),
      ...(query.foodIncluded !== undefined ? { foodIncluded: query.foodIncluded } : {}),
      ...(query.minPrice !== undefined ? { startingPricePaise: { gte: query.minPrice * 100 } } : {}),
      ...(query.maxPrice !== undefined ? { startingPricePaise: { lte: query.maxPrice * 100 } } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { city: { contains: query.search, mode: 'insensitive' } },
              { locality: { contains: query.search, mode: 'insensitive' } },
              { description: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    // If sorting by NEAREST and user coordinates are provided
    if (query.sortBy === 'NEAREST' && query.lat !== undefined && query.lng !== undefined) {
      const allMatches = await this.prisma.raw.tenantPublicProfile.findMany({
        where: {
          ...baseWhere,
          latitude: { not: null },
          longitude: { not: null },
        },
        include: { tenant: { select: { status: true } } },
      });

      const withDist = allMatches
        .map((p) => {
          const dist = haversineDistanceKm(query.lat!, query.lng!, p.latitude!, p.longitude!);
          return { ...this.mapCard(p), distanceKm: dist };
        })
        .filter((p) => (query.radiusKm ? (p.distanceKm ?? 0) <= query.radiusKm : true))
        .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));

      const total = withDist.length;
      const items = withDist.slice(skip, skip + limit);

      return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
    }

    // Standard database sorting
    let orderBy: any = { createdAt: 'desc' };
    if (query.sortBy === 'PRICE_LOW_TO_HIGH') {
      orderBy = { startingPricePaise: 'asc' };
    } else if (query.sortBy === 'PRICE_HIGH_TO_LOW') {
      orderBy = { startingPricePaise: 'desc' };
    } else if (query.sortBy === 'RECENTLY_ADDED') {
      orderBy = { createdAt: 'desc' };
    }

    const [profiles, total] = await Promise.all([
      this.prisma.raw.tenantPublicProfile.findMany({
        where: baseWhere,
        skip,
        take: limit,
        orderBy,
      }),
      this.prisma.raw.tenantPublicProfile.count({ where: baseWhere }),
    ]);

    const items = profiles.map((p) => {
      const card = this.mapCard(p);
      if (query.lat !== undefined && query.lng !== undefined && p.latitude && p.longitude) {
        card.distanceKm = haversineDistanceKm(query.lat, query.lng, p.latitude, p.longitude);
      }
      return card;
    });

    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  /**
   * Dedicated Nearby Search endpoint using user coordinates
   */
  async searchNearby(lat: number, lng: number, radiusKm = 15, limit = 12) {
    const profiles = await this.prisma.raw.tenantPublicProfile.findMany({
      where: {
        visibility: 'PUBLIC',
        tenant: { status: 'ACTIVE' },
        latitude: { not: null },
        longitude: { not: null },
      },
      take: 200,
    });

    const nearby = profiles
      .map((p) => {
        const dist = haversineDistanceKm(lat, lng, p.latitude!, p.longitude!);
        return { ...this.mapCard(p), distanceKm: dist };
      })
      .filter((p) => p.distanceKm <= radiusKm)
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, limit);

    return { items: nearby, total: nearby.length, center: { lat, lng, radiusKm } };
  }

  /**
   * Aggregate active cities with available PGs count
   */
  async getDistinctCities() {
    const profiles = await this.prisma.raw.tenantPublicProfile.findMany({
      where: {
        visibility: 'PUBLIC',
        tenant: { status: 'ACTIVE' },
        city: { not: null },
      },
      select: { city: true },
    });

    const cityCounts: Record<string, number> = {};
    for (const p of profiles) {
      if (!p.city) continue;
      const formatted = p.city.trim();
      cityCounts[formatted] = (cityCounts[formatted] || 0) + 1;
    }

    const items = Object.entries(cityCounts)
      .map(([city, count]) => ({ city, count }))
      .sort((a, b) => b.count - a.count);

    return { items, totalCities: items.length };
  }

  /**
   * Get single public PG profile by slug
   */
  async getBySlug(slug: string) {
    const profile = await this.prisma.raw.tenantPublicProfile.findFirst({
      where: {
        slug,
        visibility: 'PUBLIC',
        tenant: { status: 'ACTIVE' },
      },
    });

    if (!profile) {
      throw new NotFoundException(`Public PG with slug '${slug}' not found`);
    }

    return {
      id: profile.id,
      slug: profile.slug,
      name: profile.name,
      shortDescription: profile.shortDescription,
      description: profile.description,
      customUrl: this.sanitizeCustomUrl(profile.customUrl),
      genderPolicy: profile.genderPolicy,
      foodIncluded: profile.foodIncluded,
      foodType: profile.foodType,
      startingPricePaise: profile.startingPricePaise,
      minPricePaise: profile.minPricePaise,
      maxPricePaise: profile.maxPricePaise,
      roomTypes: (profile.roomTypes as string[]) || [],
      amenities: (profile.amenities as string[]) || [],
      rules: (profile.rules as string[]) || [],
      photos: (profile.photos as string[]) || [],
      coverImageUrl: profile.coverImageUrl,
      logoUrl: profile.logoUrl,
      contactPhone: profile.contactPhone,
      contactEmail: profile.contactEmail,
      address: profile.address,
      locality: profile.locality,
      city: profile.city,
      state: profile.state,
      pincode: profile.pincode,
      latitude: profile.latitude,
      longitude: profile.longitude,
      publishedAt: profile.publishedAt,
    };
  }

  /**
   * Sanitize and validate external custom URLs to prevent open-redirect vulnerabilities
   */
  sanitizeCustomUrl(url?: string | null): string | null {
    if (!url) return null;
    const trimmed = url.trim();
    if (!/^https?:\/\/[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(\/.*)?$/.test(trimmed)) {
      return null;
    }
    return trimmed;
  }

  private mapCard(p: any): PublicPgCard {
    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      shortDescription: p.shortDescription,
      coverImageUrl: p.coverImageUrl,
      logoUrl: p.logoUrl,
      city: p.city,
      locality: p.locality,
      address: p.address,
      startingPricePaise: p.startingPricePaise,
      genderPolicy: p.genderPolicy,
      foodIncluded: p.foodIncluded,
      foodType: p.foodType,
      roomTypes: (p.roomTypes as string[]) || [],
      amenities: (p.amenities as string[]) || [],
      customUrl: this.sanitizeCustomUrl(p.customUrl),
    };
  }
}
