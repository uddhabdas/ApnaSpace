import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import {
  createPlatformCitySchema,
  createTenantSchema,
  tenantListQuerySchema,
  updatePlatformCitySchema,
  updateTenantSchema,
} from '@apnaspace/validation';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { PlatformService } from './platform.service';
import { PlatformCitiesService } from '../cities/platform-cities.service';

@ApiTags('platform-super-admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('PLATFORM_SUPER_ADMIN')
@Controller('platform')
export class PlatformController {
  constructor(
    private readonly platform: PlatformService,
    private readonly platformCities: PlatformCitiesService,
  ) {}

  @Get('dashboard')
  async getDashboard() {
    const res = await this.platform.getDashboardMetrics();
    return { success: true, data: res, ...res };
  }

  @Get('dashboard/metrics')
  async getMetrics() {
    const res = await this.platform.getDashboardMetrics();
    return { success: true, data: res, ...res };
  }

  @Get('dashboard/analytics/beds')
  async getDashboardBedAnalytics(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
  ) {
    const res = await this.platform.getBedAnalytics({
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
      search,
    });
    return { success: true, data: res, ...res };
  }

  @Get('analytics/beds')
  async getBedAnalytics(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
  ) {
    const res = await this.platform.getBedAnalytics({
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 20,
      search,
    });
    return { success: true, data: res, ...res };
  }

  @Get('tenants')
  async listTenants(@Query(new ZodValidationPipe(tenantListQuerySchema)) query: unknown) {
    const res = await this.platform.listTenants(tenantListQuerySchema.parse(query));
    return { ...res, success: true, data: res.items };
  }

  @Post('tenants')
  @HttpCode(201)
  async createTenant(
    @Req() req: Request,
    @Body(new ZodValidationPipe(createTenantSchema)) body: unknown,
  ) {
    const input = createTenantSchema.parse(body);
    const res = await this.platform.createTenant(input, req.user?.id);
    const { tenant, ...restRes } = res;
    return {
      ...restRes,
      success: true,
      tenant,
      id: tenant.id,
      data: {
        ...tenant,
        tenant,
        owner: res.ownerUser,
        publicProfile: res.publicProfile,
        subscription: res.subscription,
      },
    };
  }

  @Get('tenants/:id')
  async getTenant(@Param('id') id: string) {
    const res = await this.platform.getTenant(id);
    return { success: true, data: res };
  }

  @Put('tenants/:id')
  async updateTenantPut(
    @Param('id') id: string,
    @Req() req: Request,
    @Body(new ZodValidationPipe(updateTenantSchema)) body: unknown,
  ) {
    const input = updateTenantSchema.parse(body);
    const res = await this.platform.updateTenant(id, input, req.user?.id);
    return { success: true, data: res, ...res };
  }

  @Patch('tenants/:id')
  async updateTenantPatch(
    @Param('id') id: string,
    @Req() req: Request,
    @Body(new ZodValidationPipe(updateTenantSchema)) body: unknown,
  ) {
    const input = updateTenantSchema.parse(body);
    const res = await this.platform.updateTenant(id, input, req.user?.id);
    return { success: true, data: res, ...res };
  }

  @Get('tenants/:id/hierarchy')
  async getHierarchy(@Param('id') id: string) {
    const res = await this.platform.getTenantHierarchy(id);
    return { success: true, data: res, ...res };
  }

  @Post('tenants/:id/assign-owner')
  @HttpCode(200)
  async assignOwner(
    @Param('id') id: string,
    @Req() req: Request,
    @Body() body: any,
  ) {
    const res = await this.platform.assignOwner(id, body, req.user?.id);
    return {
      ...res,
      success: true,
      data: res.data || { owner: res.owner },
    };
  }

  @Post('tenants/:id/owner')
  @HttpCode(200)
  async assignOwnerAlias(
    @Param('id') id: string,
    @Req() req: Request,
    @Body() body: any,
  ) {
    const res = await this.platform.assignOwner(id, body, req.user?.id);
    return {
      ...res,
      success: true,
      data: res.data || { owner: res.owner },
    };
  }

  @Get('activity')
  async getActivity(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('action') action?: string,
  ) {
    const res = await this.platform.getPlatformActivity({
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 25,
      action,
    });
    return { ...res, success: true, data: res.items };
  }

  @Get('search')
  async search(@Query('q') q?: string) {
    const res = await this.platform.globalSearch(q || '');
    return { success: true, data: res, ...res };
  }

  @Get('cities')
  async listCities(@Query('includeInactive') includeInactive?: string) {
    const res = await this.platformCities.listAll(includeInactive === 'true');
    return { success: true, data: res.items, items: res.items, total: res.total };
  }

  @Post('cities')
  @HttpCode(201)
  async createCity(@Body(new ZodValidationPipe(createPlatformCitySchema)) body: unknown) {
    return this.platformCities.create(createPlatformCitySchema.parse(body));
  }

  @Patch('cities/:id')
  async patchCity(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updatePlatformCitySchema)) body: unknown,
  ) {
    return this.platformCities.update(id, updatePlatformCitySchema.parse(body));
  }
}
