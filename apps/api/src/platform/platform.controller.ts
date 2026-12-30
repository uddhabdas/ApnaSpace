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
import { z } from 'zod';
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
    @Body(
      new ZodValidationPipe(
        z.object({
          fullName: z.string().min(2).max(120).optional(),
          email: z.string().email().optional(),
          mobile: z.string().min(8).max(20).optional(),
          password: z.string().min(8).max(128).optional(),
          userId: z.string().uuid().optional(),
        }),
      ),
    )
    body: Record<string, unknown>,
  ) {
    const res = await this.platform.assignOwner(id, body as any, req.user?.id);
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
    @Body(
      new ZodValidationPipe(
        z.object({
          fullName: z.string().min(2).max(120).optional(),
          email: z.string().email().optional(),
          mobile: z.string().min(8).max(20).optional(),
          password: z.string().min(8).max(128).optional(),
          userId: z.string().uuid().optional(),
        }),
      ),
    )
    body: Record<string, unknown>,
  ) {
    const res = await this.platform.assignOwner(id, body as any, req.user?.id);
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

  @Get('users')
  async listUsers(
    @Query('search') search?: string,
    @Query('role') role?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const res = await this.platform.listUsers({
      search,
      role,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 50,
    });
    return { ...res, success: true, data: res.items };
  }

  @Get('properties')
  async listProperties(
    @Query('search') search?: string,
    @Query('city') city?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const res = await this.platform.listGlobalProperties({
      search,
      city,
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 50,
    });
    return { ...res, success: true, data: res.items };
  }

  @Get('revenue')
  async getRevenue() {
    const res = await this.platform.getRevenueSummary();
    return { success: true, data: res, ...res };
  }

  @Get('payouts')
  async getPayouts() {
    const res = await this.platform.getPayoutsSummary();
    return { success: true, data: res.items, ...res };
  }

  @Post('tenants/:id/approve')
  @HttpCode(200)
  async approveTenant(@Param('id') id: string, @Req() req: Request) {
    const res = await this.platform.approveTenant(id, req.user?.id);
    return { success: true, data: res };
  }
}
