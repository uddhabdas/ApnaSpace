import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { createFloorSchema, updateBuildingSchema } from '@apnaspace/validation';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { PropertyService } from './property.service';

@ApiTags('buildings')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('buildings')
export class BuildingsController {
  constructor(private readonly properties: PropertyService) {}

  @Get(':id')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  get(@Param('id') id: string) {
    return this.properties.getBuilding(id);
  }

  @Patch(':id')
  @Roles('PG_OWNER', 'PG_MANAGER')
  update(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateBuildingSchema)) body: unknown,
  ) {
    return this.properties.updateBuilding(id, updateBuildingSchema.parse(body));
  }

  @Post(':id/deactivate')
  @HttpCode(200)
  @Roles('PG_OWNER', 'PG_MANAGER')
  deactivate(@Param('id') id: string) {
    return this.properties.deactivateBuilding(id);
  }

  @Get(':id/floors')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  floors(@Param('id') id: string) {
    return this.properties.listFloors(id);
  }

  @Post(':id/floors')
  @HttpCode(201)
  @Roles('PG_OWNER', 'PG_MANAGER')
  createFloor(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(createFloorSchema)) body: unknown,
  ) {
    return this.properties.createFloor(id, createFloorSchema.parse(body));
  }
}
