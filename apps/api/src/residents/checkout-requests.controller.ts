import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  approveCheckoutRequestSchema,
  checkoutRequestListSchema,
  completeCheckoutSchema,
  rejectCheckoutRequestSchema,
} from '@apnaspace/validation';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { StayOpsService } from './stay-ops.service';

@ApiTags('checkout-requests')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('checkout-requests')
export class CheckoutRequestsController {
  constructor(private readonly stayOps: StayOpsService) {}

  @Get()
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  list(@Query(new ZodValidationPipe(checkoutRequestListSchema)) query: unknown) {
    return this.stayOps.listCheckoutRequests(checkoutRequestListSchema.parse(query));
  }

  @Get(':id')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  get(@Param('id') id: string) {
    return this.stayOps.getCheckoutRequest(id);
  }

  @Post(':id/approve')
  @HttpCode(200)
  @Roles('PG_OWNER', 'PG_MANAGER')
  approve(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(approveCheckoutRequestSchema)) body: unknown,
  ) {
    return this.stayOps.approveCheckoutRequest(
      id,
      approveCheckoutRequestSchema.parse(body),
    );
  }

  @Post(':id/reject')
  @HttpCode(200)
  @Roles('PG_OWNER', 'PG_MANAGER')
  reject(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(rejectCheckoutRequestSchema)) body: unknown,
  ) {
    return this.stayOps.rejectCheckoutRequest(
      id,
      rejectCheckoutRequestSchema.parse(body),
    );
  }

  @Post(':id/complete')
  @HttpCode(200)
  @Roles('PG_OWNER', 'PG_MANAGER')
  complete(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(completeCheckoutSchema)) body: unknown,
  ) {
    return this.stayOps.completeCheckout(
      id,
      completeCheckoutSchema.parse(body),
    );
  }

  @Get(':id/settlement/preview')
  @Roles('PG_OWNER', 'PG_MANAGER')
  preview(@Param('id') id: string) {
    return this.stayOps.getCheckoutRequest(id).then((r) => {
      const stayId = (r as any).data.stayId;
      return this.stayOps.previewSettlement(stayId);
    });
  }
}
