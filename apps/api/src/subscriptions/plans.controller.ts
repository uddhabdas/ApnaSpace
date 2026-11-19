import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { createPlanSchema, updatePlanSchema } from '@apnaspace/validation';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { PlansService } from './plans.service';

@ApiTags('plans')
@Controller()
export class PlansController {
  constructor(private readonly plans: PlansService) {}

  /**
   * Public or Owner endpoint to compare active subscription plans
   */
  @Get('subscriptions/plans')
  async getPublicPlans() {
    const data = await this.plans.listPlans(false);
    return { success: true, data };
  }

  /**
   * Tenant Owner: List active commercial subscription plans
   */
  @Get('owner/billing/plans')
  async getOwnerPlans() {
    const data = await this.plans.listPlans(false);
    return { success: true, data };
  }

  /**
   * Super Admin: List all plans (including inactive)
   */
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PLATFORM_SUPER_ADMIN')
  @Get('platform/plans')
  async listAdminPlans(@Query('all') all?: string) {
    const data = await this.plans.listPlans(true);
    return { success: true, data };
  }

  /**
   * Super Admin: Create a new plan
   */
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PLATFORM_SUPER_ADMIN')
  @Post('platform/plans')
  async createPlan(
    @Body(new ZodValidationPipe(createPlanSchema)) body: unknown,
  ) {
    const data = await this.plans.createPlan(createPlanSchema.parse(body));
    return { success: true, data };
  }

  /**
   * Super Admin: Update plan pricing, entitlements, or status
   */
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PLATFORM_SUPER_ADMIN')
  @Patch('platform/plans/:id')
  async updatePlan(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updatePlanSchema)) body: unknown,
  ) {
    const data = await this.plans.updatePlan(id, updatePlanSchema.parse(body));
    return { success: true, data };
  }

  /**
   * Super Admin: Soft deactivate a plan
   */
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PLATFORM_SUPER_ADMIN')
  @Delete('platform/plans/:id')
  async deactivatePlan(@Param('id') id: string) {
    const data = await this.plans.deactivatePlan(id);
    return { success: true, data };
  }
}
