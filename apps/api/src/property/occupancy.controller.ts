import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { occupancyFilterSchema } from '@apnaspace/validation';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { OccupancyService } from './occupancy.service';

@ApiTags('occupancy')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('occupancy')
export class OccupancyController {
  constructor(private readonly occupancy: OccupancyService) {}

  @Get()
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  summarize(@Query(new ZodValidationPipe(occupancyFilterSchema)) query: unknown) {
    return this.occupancy.summarize(occupancyFilterSchema.parse(query));
  }
}
