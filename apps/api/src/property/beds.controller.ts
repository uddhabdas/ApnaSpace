import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { BedStatus } from '@apnaspace/database';
import { bedFilterSchema, bedHistorySchema, updateBedSchema } from '@apnaspace/validation';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { StayOpsService } from '../residents/stay-ops.service';
import { PropertyService } from './property.service';

@ApiTags('beds')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('beds')
export class BedsController {
  constructor(
    private readonly properties: PropertyService,
    private readonly stayOps: StayOpsService,
  ) {}

  @Get()
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  list(@Query(new ZodValidationPipe(bedFilterSchema)) query: unknown) {
    const parsed = bedFilterSchema.parse(query);
    return this.properties.queryBeds({
      ...parsed,
      status: parsed.status as BedStatus | undefined,
    });
  }

  @Get('available')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  available(@Query(new ZodValidationPipe(bedFilterSchema)) query: unknown) {
    const parsed = bedFilterSchema.parse(query);
    return this.properties.queryBeds({
      ...parsed,
      status: BedStatus.AVAILABLE,
    });
  }

  @Get(':id')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  get(@Param('id') id: string) {
    return this.properties.getBed(id);
  }

  @Get(':id/history')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  history(
    @Param('id') id: string,
    @Query(new ZodValidationPipe(bedHistorySchema)) query: unknown,
  ) {
    return this.stayOps.getBedHistory(id, bedHistorySchema.parse(query));
  }

  @Patch(':id')
  @Roles('PG_OWNER', 'PG_MANAGER')
  update(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateBedSchema)) body: unknown,
  ) {
    return this.properties.updateBed(id, updateBedSchema.parse(body));
  }

  @Post(':id/deactivate')
  @HttpCode(200)
  @Roles('PG_OWNER', 'PG_MANAGER')
  deactivate(@Param('id') id: string) {
    return this.properties.deactivateBed(id);
  }
}
