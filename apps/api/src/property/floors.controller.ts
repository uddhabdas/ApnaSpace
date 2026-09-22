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
import { createRoomSchema, paginationSchema, updateFloorSchema } from '@apnaspace/validation';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { PropertyService } from './property.service';

@ApiTags('floors')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('floors')
export class FloorsController {
  constructor(private readonly properties: PropertyService) {}

  @Get(':id')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  get(@Param('id') id: string) {
    return this.properties.getFloor(id);
  }

  @Patch(':id')
  @Roles('PG_OWNER', 'PG_MANAGER')
  update(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateFloorSchema)) body: unknown,
  ) {
    return this.properties.updateFloor(id, updateFloorSchema.parse(body));
  }

  @Post(':id/deactivate')
  @HttpCode(200)
  @Roles('PG_OWNER', 'PG_MANAGER')
  deactivate(@Param('id') id: string) {
    return this.properties.deactivateFloor(id);
  }

  @Get(':id/rooms')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  rooms(
    @Param('id') id: string,
    @Query(new ZodValidationPipe(paginationSchema)) query: unknown,
  ) {
    return this.properties.listRooms(id, paginationSchema.parse(query));
  }

  @Post(':id/rooms')
  @HttpCode(201)
  @Roles('PG_OWNER', 'PG_MANAGER')
  createRoom(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(createRoomSchema)) body: unknown,
  ) {
    return this.properties.createRoom(id, createRoomSchema.parse(body));
  }
}
