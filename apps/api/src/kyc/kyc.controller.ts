import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { kycStartSchema, kycWebhookSchema } from '@apnaspace/validation';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { KycService } from './kyc.service';

@ApiTags('kyc')
@Controller()
export class KycController {
  constructor(private readonly kyc: KycService) {}

  @Get('kyc/me')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('RESIDENT')
  me(@Req() req: Request) {
    return this.kyc.getMe(req.user!.id);
  }

  @Post('kyc/me/start')
  @HttpCode(201)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('RESIDENT')
  start(@Req() req: Request, @Body(new ZodValidationPipe(kycStartSchema)) body: unknown) {
    const ip = req.ip;
    return this.kyc.start(req.user!.id, kycStartSchema.parse(body), ip);
  }

  @Post('kyc/me/refresh')
  @HttpCode(200)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('RESIDENT')
  refresh(@Req() req: Request) {
    return this.kyc.refresh(req.user!.id);
  }

  @Post('kyc/me/retry')
  @HttpCode(201)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('RESIDENT')
  retry(@Req() req: Request, @Body(new ZodValidationPipe(kycStartSchema)) body: unknown) {
    return this.kyc.retry(req.user!.id, kycStartSchema.parse(body), req.ip);
  }

  /** Stub/dev only — completes in-progress verification without a real vendor. */
  @Post('kyc/me/simulate')
  @HttpCode(200)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('RESIDENT')
  simulate(
    @Req() req: Request,
    @Body() body: { outcome?: 'VERIFIED' | 'FAILED' | 'EXPIRED' },
  ) {
    return this.kyc.simulateStub(req.user!.id, body?.outcome ?? 'VERIFIED');
  }

  @Get('residents/:id/kyc')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  forResident(@Param('id') id: string) {
    return this.kyc.getForResident(id);
  }

  @Post('webhooks/kyc/:provider')
  @HttpCode(200)
  webhook(
    @Param('provider') provider: string,
    @Body(new ZodValidationPipe(kycWebhookSchema)) body: unknown,
  ) {
    return this.kyc.handleWebhook(provider, kycWebhookSchema.parse(body));
  }
}
