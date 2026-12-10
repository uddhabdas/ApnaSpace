import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import {
  createCommunityPostSchema,
  exportRangeSchema,
  pollVoteSchema,
  pushSubscribeSchema,
  scheduleVisitSchema,
  updateLeadStatusSchema,
} from '@apnaspace/validation';
import { z } from 'zod';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { AccountingExportsService } from './accounting-exports.service';
import { CommunityService } from './community.service';
import { LeadsService } from './leads.service';
import { PushNotificationsService } from './push-notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { TenantContext } from '../tenant/tenant-context';

const billingSettingsSchema = z.object({
  gstin: z.string().max(20).optional().nullable(),
  legalName: z.string().max(200).optional().nullable(),
  defaultSacCode: z.string().max(16).optional(),
  defaultGstRateBps: z.number().int().min(0).max(2800).optional(),
  tokenBookingAmountPaise: z.number().int().min(0).optional(),
});

@ApiTags('growth')
@Controller()
export class GrowthController {
  constructor(
    private readonly leads: LeadsService,
    private readonly community: CommunityService,
    private readonly exports: AccountingExportsService,
    private readonly push: PushNotificationsService,
    private readonly prisma: PrismaService,
  ) {}

  @Get('leads')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PG_OWNER', 'PG_MANAGER')
  async listLeads(@Query('status') status?: string) {
    return this.leads.listForTenant(status);
  }

  @Patch('leads/:id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PG_OWNER', 'PG_MANAGER')
  async patchLeadStatus(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateLeadStatusSchema)) body: unknown,
  ) {
    const parsed = updateLeadStatusSchema.parse(body);
    return this.leads.updateStatus(id, parsed.status);
  }

  @Patch('leads/:id/visit')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PG_OWNER', 'PG_MANAGER')
  async scheduleVisit(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(scheduleVisitSchema)) body: unknown,
  ) {
    return this.leads.scheduleVisit(id, scheduleVisitSchema.parse(body));
  }

  @Post('leads/:id/mark-token-paid')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PG_OWNER', 'PG_MANAGER')
  async markTokenPaid(@Param('id') id: string, @Body() body: { paymentReference?: string }) {
    return this.leads.markTokenPaid(id, body.paymentReference);
  }

  @Get('community/posts')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF', 'RESIDENT')
  async listCommunityPosts() {
    return this.community.listPosts();
  }

  @Post('community/posts')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PG_OWNER', 'PG_MANAGER')
  async createCommunityPost(@Req() req: Request, @Body(new ZodValidationPipe(createCommunityPostSchema)) body: unknown) {
    return this.community.createPost(req.user!.id, createCommunityPostSchema.parse(body));
  }

  @Post('community/posts/:id/vote')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('RESIDENT')
  async votePoll(
    @Param('id') postId: string,
    @Req() req: Request,
    @Body(new ZodValidationPipe(pollVoteSchema)) body: unknown,
  ) {
    const resident = await this.prisma.db.resident.findFirst({
      where: { userId: req.user!.id },
    });
    if (!resident) {
      return { success: false, error: 'Resident profile not found' };
    }
    return this.community.vote(resident.id, postId, pollVoteSchema.parse(body).optionKey);
  }

  @Get('exports/gst-invoices.csv')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PG_OWNER', 'PG_MANAGER')
  @Header('Content-Type', 'text/csv')
  async gstCsv(@Query(new ZodValidationPipe(exportRangeSchema)) query: unknown, @Res() res: Response) {
    const csv = await this.exports.gstInvoicesCsv(exportRangeSchema.parse(query));
    res.setHeader('Content-Disposition', 'attachment; filename="gst-invoices.csv"');
    res.send(csv);
  }

  @Get('exports/tally-payments.csv')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PG_OWNER', 'PG_MANAGER')
  @Header('Content-Type', 'text/csv')
  async tallyCsv(@Query(new ZodValidationPipe(exportRangeSchema)) query: unknown, @Res() res: Response) {
    const csv = await this.exports.tallyPaymentsCsv(exportRangeSchema.parse(query));
    res.setHeader('Content-Disposition', 'attachment; filename="tally-payments.csv"');
    res.send(csv);
  }

  @Get('push/vapid-public-key')
  vapidKey() {
    return { success: true, data: { publicKey: this.push.getVapidPublicKey() } };
  }

  @Post('push/subscribe')
  @UseGuards(JwtAuthGuard)
  async subscribe(@Req() req: Request, @Body(new ZodValidationPipe(pushSubscribeSchema)) body: unknown) {
    return this.push.subscribe(req.user!.id, pushSubscribeSchema.parse(body));
  }

  @Post('push/unsubscribe')
  @UseGuards(JwtAuthGuard)
  async unsubscribe(@Req() req: Request, @Body() body: { endpoint: string }) {
    return this.push.unsubscribe(req.user!.id, body.endpoint);
  }

  @Get('settings/billing')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PG_OWNER', 'PG_MANAGER')
  async getBillingSettings() {
    const tenantId = TenantContext.requireTenantId();
    const settings = await this.prisma.raw.tenantSettings.findUnique({ where: { tenantId } });
    return {
      success: true,
      data: {
        gstin: settings?.gstin ?? null,
        legalName: settings?.legalName ?? null,
        defaultSacCode: settings?.defaultSacCode ?? '996311',
        defaultGstRateBps: settings?.defaultGstRateBps ?? 1800,
        tokenBookingAmountPaise: settings?.tokenBookingAmountPaise ?? 500_000,
      },
    };
  }

  @Patch('settings/billing')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('PG_OWNER')
  async patchBillingSettings(@Body(new ZodValidationPipe(billingSettingsSchema)) body: unknown) {
    const tenantId = TenantContext.requireTenantId();
    const parsed = billingSettingsSchema.parse(body);
    const updated = await this.prisma.raw.tenantSettings.update({
      where: { tenantId },
      data: parsed,
    });
    return { success: true, data: updated };
  }
}