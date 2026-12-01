import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RoomStatus } from '@apnaspace/database';
import { createBedSchema, roomFilterSchema, updateRoomSchema } from '@apnaspace/validation';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { OccupancyService } from './occupancy.service';
import { PropertyService } from './property.service';

@ApiTags('rooms')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('rooms')
export class RoomsController {
  constructor(
    private readonly properties: PropertyService,
    private readonly occupancy: OccupancyService,
  ) {}

  @Get()
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  list(@Query(new ZodValidationPipe(roomFilterSchema)) query: unknown) {
    const parsed = roomFilterSchema.parse(query);
    return this.properties.queryRooms({
      ...parsed,
      status: parsed.status as RoomStatus | undefined,
    });
  }

  @Get(':id')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  get(@Param('id') id: string) {
    return this.properties.getRoom(id);
  }

  @Delete(':id')
  @Roles('PG_OWNER', 'PG_MANAGER')
  delete(@Param('id') id: string) {
    return this.properties.deleteOrArchiveRoom(id);
  }

  @Patch(':id')
  @Roles('PG_OWNER', 'PG_MANAGER')
  update(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateRoomSchema)) body: unknown,
  ) {
    return this.properties.updateRoom(id, updateRoomSchema.parse(body));
  }

  @Post(':id/deactivate')
  @HttpCode(200)
  @Roles('PG_OWNER', 'PG_MANAGER')
  deactivate(@Param('id') id: string) {
    return this.properties.deactivateRoom(id);
  }

  @Get(':id/beds')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  beds(@Param('id') id: string) {
    return this.properties.listBeds(id);
  }

  @Post(':id/beds')
  @HttpCode(201)
  @Roles('PG_OWNER', 'PG_MANAGER')
  createBed(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(createBedSchema)) body: unknown,
  ) {
    return this.properties.createBed(id, createBedSchema.parse(body));
  }

  @Get(':id/occupancy')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  roomOccupancy(@Param('id') id: string) {
    return this.occupancy.roomOccupancy(id);
  }
}
