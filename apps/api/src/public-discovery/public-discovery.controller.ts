import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { publicDiscoveryQuerySchema } from '@apnaspace/validation';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { PublicDiscoveryService } from './public-discovery.service';

@ApiTags('public-discovery')
@Controller('public/pgs')
export class PublicDiscoveryController {
  constructor(private readonly discovery: PublicDiscoveryService) {}

  @Get()
  search(@Query(new ZodValidationPipe(publicDiscoveryQuerySchema)) query: unknown) {
    return this.discovery.searchPgs(publicDiscoveryQuerySchema.parse(query));
  }

  @Get('nearby')
  nearby(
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
      return { items: [], total: 0, error: 'Valid lat and lng query parameters are required' };
    }

    return this.discovery.searchNearby(parsedLat, parsedLng, parsedRadius, parsedLimit);
  }

  @Get('cities')
  cities() {
    return this.discovery.getDistinctCities();
  }

  @Get(':slug')
  getBySlug(@Param('slug') slug: string) {
    return this.discovery.getBySlug(slug);
  }
}
