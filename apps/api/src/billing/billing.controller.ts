import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  cancelInvoiceSchema,
  createRentPlanSchema,
  generateInvoiceSchema,
  invoiceListQuerySchema,
  updateRentPlanSchema,
  updateStayTermsSchema,
} from '@apnaspace/validation';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { TenantContext } from '../tenant/tenant-context';
import { BillingService } from './billing.service';

@ApiTags('billing')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class BillingController {
  constructor(private readonly billing: BillingService) {}

  @Get('rent-plans')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  listPlans() {
    return this.billing.listRentPlans();
  }

  @Post('rent-plans')
  @HttpCode(201)
  @Roles('PG_OWNER', 'PG_MANAGER')
  createPlan(@Body(new ZodValidationPipe(createRentPlanSchema)) body: unknown) {
    return this.billing.createRentPlan(createRentPlanSchema.parse(body));
  }

  @Patch('rent-plans/:id')
  @Roles('PG_OWNER', 'PG_MANAGER')
  updatePlan(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateRentPlanSchema)) body: unknown,
  ) {
    return this.billing.updateRentPlan(id, updateRentPlanSchema.parse(body));
  }

  @Get('stays/:id')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  getStay(@Param('id') id: string) {
    return this.billing.getStay(id);
  }

  @Patch('stays/:id/terms')
  @Roles('PG_OWNER', 'PG_MANAGER')
  updateTerms(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateStayTermsSchema)) body: unknown,
  ) {
    return this.billing.updateStayTerms(id, updateStayTermsSchema.parse(body));
  }

  @Get('stays/:id/deposit')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  getDeposit(@Param('id') id: string) {
    return this.billing.getDeposit(id);
  }

  @Post('stays/:id/deposit')
  @HttpCode(200)
  @Roles('PG_OWNER', 'PG_MANAGER')
  ensureDeposit(@Param('id') id: string) {
    return this.billing.ensureDeposit(id);
  }

  @Post('stays/:id/invoices/generate')
  @HttpCode(201)
  @Roles('PG_OWNER', 'PG_MANAGER')
  generate(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(generateInvoiceSchema)) body: unknown,
  ) {
    return this.billing.generateForStay(id, generateInvoiceSchema.parse(body ?? {}));
  }

  @Get('invoices')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  list(@Query(new ZodValidationPipe(invoiceListQuerySchema)) query: unknown) {
    return this.billing.listInvoices(invoiceListQuerySchema.parse(query));
  }

  @Get('invoices/:id')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF', 'RESIDENT')
  get(@Param('id') id: string, @Req() req: Request) {
    return this.billing.getInvoice(id, { id: req.user!.id, role: req.user?.role });
  }

  @Post('invoices/:id/issue')
  @HttpCode(200)
  @Roles('PG_OWNER', 'PG_MANAGER')
  issue(@Param('id') id: string) {
    return this.billing.issueInvoice(id);
  }

  @Post('invoices/:id/cancel')
  @HttpCode(200)
  @Roles('PG_OWNER', 'PG_MANAGER')
  cancel(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(cancelInvoiceSchema)) body: unknown,
  ) {
    return this.billing.cancelInvoice(id, cancelInvoiceSchema.parse(body ?? {}));
  }

  @Get('residents/me/invoices')
  @Roles('RESIDENT')
  myInvoices(
    @Req() req: Request,
    @Query(new ZodValidationPipe(invoiceListQuerySchema)) query: unknown,
  ) {
    const parsed = invoiceListQuerySchema.parse(query);
    return this.billing.listMyInvoices(req.user!.id, parsed);
  }

  /** Manual overdue sweep for current tenant (also run by worker). */
  @Post('billing/mark-overdue')
  @HttpCode(200)
  @Roles('PG_OWNER', 'PG_MANAGER')
  markOverdue() {
    return this.billing.markOverdueInvoices(TenantContext.requireTenantId());
  }
}
