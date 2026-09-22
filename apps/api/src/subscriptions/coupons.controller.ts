import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  createCouponSchema,
  updateCouponSchema,
  validateCouponSchema,
} from '@apnaspace/validation';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { TenantContext } from '../tenant/tenant-context';
import { CouponsService } from './coupons.service';

@ApiTags('coupons')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class CouponsController {
  constructor(private readonly coupons: CouponsService) {}

  /**
   * Super Admin: List all coupons
   */
  @Roles('PLATFORM_SUPER_ADMIN')
  @Get('platform/coupons')
  async listCoupons() {
    const data = await this.coupons.listCoupons();
    return { success: true, data };
  }

  /**
   * Super Admin: Create a new discount coupon
   */
  @Roles('PLATFORM_SUPER_ADMIN')
  @Post('platform/coupons')
  async createCoupon(
    @Body(new ZodValidationPipe(createCouponSchema)) body: unknown,
  ) {
    const data = await this.coupons.createCoupon(createCouponSchema.parse(body));
    return { success: true, data };
  }

  /**
   * Super Admin: Update coupon status, validity or max redemptions
   */
  @Roles('PLATFORM_SUPER_ADMIN')
  @Patch('platform/coupons/:id')
  async updateCoupon(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateCouponSchema)) body: unknown,
  ) {
    const data = await this.coupons.updateCoupon(id, updateCouponSchema.parse(body));
    return { success: true, data };
  }

  /**
   * Owner: Validate coupon before payment
   */
  @Roles('PG_OWNER')
  @Post('owner/billing/coupons/validate')
  async validateCoupon(
    @Body(new ZodValidationPipe(validateCouponSchema)) body: unknown,
  ) {
    const input = validateCouponSchema.parse(body);
    const tenantId = TenantContext.requireTenantId();
    const data = await this.coupons.validateCoupon(input.code, input.planId, tenantId);
    return { success: true, data };
  }
}
