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
import {
  createBuildingSchema,
  createPropertySchema,
  paginationSchema,
  updatePropertySchema,
} from '@apnaspace/validation';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { OccupancyService } from './occupancy.service';
import { PropertyService } from './property.service';

@ApiTags('properties')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('properties')
export class PropertiesController {
  constructor(
    private readonly properties: PropertyService,
    private readonly occupancy: OccupancyService,
  ) {}

  @Get()
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  list(@Query(new ZodValidationPipe(paginationSchema)) query: unknown) {
    return this.properties.listProperties(paginationSchema.parse(query));
  }

  @Post()
  @HttpCode(201)
  @Roles('PG_OWNER', 'PG_MANAGER')
  create(@Body(new ZodValidationPipe(createPropertySchema)) body: unknown) {
    return this.properties.createProperty(createPropertySchema.parse(body));
  }

  @Get(':id')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  get(@Param('id') id: string) {
    return this.properties.getProperty(id);
  }

  @Patch(':id')
  @Roles('PG_OWNER', 'PG_MANAGER')
  update(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updatePropertySchema)) body: unknown,
  ) {
    return this.properties.updateProperty(id, updatePropertySchema.parse(body));
  }

  @Post(':id/deactivate')
  @HttpCode(200)
  @Roles('PG_OWNER')
  deactivate(@Param('id') id: string) {
    return this.properties.deactivateProperty(id);
  }

  @Get(':id/buildings')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  buildings(@Param('id') id: string) {
    return this.properties.listBuildings(id);
  }

  @Post(':id/buildings')
  @HttpCode(201)
  @Roles('PG_OWNER', 'PG_MANAGER')
  createBuilding(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(createBuildingSchema)) body: unknown,
  ) {
    return this.properties.createBuilding(id, createBuildingSchema.parse(body));
  }

  @Get(':id/occupancy')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  propertyOccupancy(@Param('id') id: string) {
    return this.occupancy.summarize({ propertyId: id });
  }
}
