import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PlatformCitiesService } from './platform-cities.service';

@ApiTags('public-cities')
@Controller('public/cities')
export class PublicCitiesController {
  constructor(private readonly cities: PlatformCitiesService) {}

  @Get()
  async list() {
    const res = await this.cities.listPublic();
    return { success: true, data: res.items, items: res.items, total: res.total };
  }
}