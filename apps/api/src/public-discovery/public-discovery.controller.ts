import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { publicDiscoveryQuerySchema } from '@apnaspace/validation';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { PlatformCitiesService } from '../cities/platform-cities.service';
import { PublicDiscoveryService } from './public-discovery.service';

@ApiTags('public-discovery')
@Controller('public/pgs')
export class PublicDiscoveryController {
  constructor(
    private readonly discovery: PublicDiscoveryService,
    private readonly platformCities: PlatformCitiesService,
  ) {}

  @Get()
  async search(@Query(new ZodValidationPipe(publicDiscoveryQuerySchema)) query: unknown) {
    const res = await this.discovery.searchPgs(publicDiscoveryQuerySchema.parse(query));
    return { ...res, success: true, data: res.items };
  }

  @Get('nearby')
  async nearby(
    @Query('lat') lat: string,
    @Query('lng') lng: string,
    @Query('radiusKm') radiusKm?: string,
    @Query('limit') limit?: string,
  ) {
    const parsedLat = parseFloat(lat);
    const parsedLng = parseFloat(lng);
    const parsedRadius = radiusKm ? parseFloat(radiusKm) : 15;
    const parsedLimit = limit ? parseInt(limit, 10) : 12;

    if (isNaN(parsedLat) || isNaN(parsedLng)) {
      return { success: false, data: [], items: [], total: 0, error: 'Valid lat and lng query parameters are required' };
    }

    const res = await this.discovery.searchNearby(parsedLat, parsedLng, parsedRadius, parsedLimit);
    return { ...res, success: true, data: res.items };
  }

  @Get('cities')
  async cities() {
    const res = await this.platformCities.listPublic();
    const items = res.items.map((c) => ({ city: c.name, count: c.pgCount, state: c.state }));
    return { items, totalCities: items.length, success: true, data: items };
  }

  @Get(':slug')
  async getBySlug(@Param('slug') slug: string) {
    const res = await this.discovery.getBySlug(slug);
    return { success: true, data: res, ...res };
  }
}
