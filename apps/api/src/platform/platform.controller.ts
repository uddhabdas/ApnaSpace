import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import {
  createTenantSchema,
  tenantListQuerySchema,
  updateTenantSchema,
} from '@apnaspace/validation';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { PlatformService } from './platform.service';

@ApiTags('platform-super-admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('PLATFORM_SUPER_ADMIN')
@Controller('platform')
export class PlatformController {
  constructor(private readonly platform: PlatformService) {}

  @Get('dashboard/metrics')
  getMetrics() {
    return this.platform.getDashboardMetrics();
  }

  @Get('dashboard/analytics/beds')
  getBedAnalytics(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
  ) {
    return this.platform.getBedAnalytics({
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
      search,
    });
  }

  @Get('tenants')
  listTenants(@Query(new ZodValidationPipe(tenantListQuerySchema)) query: unknown) {
    return this.platform.listTenants(tenantListQuerySchema.parse(query));
  }

  @Post('tenants')
  @HttpCode(201)
  createTenant(
    @Req() req: Request,
    @Body(new ZodValidationPipe(createTenantSchema)) body: unknown,
  ) {
    const input = createTenantSchema.parse(body);
    return this.platform.createTenant(input, req.user?.id);
  }

  @Get('tenants/:id')
  getTenant(@Param('id') id: string) {
    return this.platform.getTenant(id);
  }

  @Put('tenants/:id')
  updateTenant(
    @Param('id') id: string,
    @Req() req: Request,
    @Body(new ZodValidationPipe(updateTenantSchema)) body: unknown,
  ) {
    const input = updateTenantSchema.parse(body);
    return this.platform.updateTenant(id, input, req.user?.id);
  }

  @Get('tenants/:id/hierarchy')
  getHierarchy(@Param('id') id: string) {
    return this.platform.getTenantHierarchy(id);
  }

  @Post('tenants/:id/assign-owner')
  @HttpCode(200)
  assignOwner(
    @Param('id') id: string,
    @Req() req: Request,
    @Body('ownerId') ownerId: string,
  ) {
    return this.platform.assignOwner(id, ownerId, req.user?.id);
  }

  @Get('activity')
  getActivity(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('action') action?: string,
  ) {
    return this.platform.getPlatformActivity({
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 25,
      action,
    });
  }

  @Get('search')
  search(@Query('q') q?: string) {
    return this.platform.globalSearch(q || '');
  }
}
