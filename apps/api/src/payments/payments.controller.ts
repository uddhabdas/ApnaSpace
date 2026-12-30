import {
  Body,
  Controller,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  createRefundSchema,
  paymentListQuerySchema,
  recordManualPaymentSchema,
} from '@apnaspace/validation';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import PaymentsService from './payments.service';
import { ReceiptsService } from './receipts.service';
import { RefundsService } from './refunds.service';

@ApiTags('payments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class PaymentsController {
  constructor(
    private readonly paymentsService: PaymentsService,
    private readonly receiptsService: ReceiptsService,
    private readonly refundsService: RefundsService,
  ) {}

  @Get('payments')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  listPayments(@Query(new ZodValidationPipe(paymentListQuerySchema)) query: unknown) {
    return this.paymentsService.listPayments(paymentListQuerySchema.parse(query));
  }

  @Get('payments/stats')
  @Roles('PG_OWNER', 'PG_MANAGER')
  getPaymentDashboardStats() {
    return this.paymentsService.getPaymentDashboardStats();
  }

  @Get('payments/:id')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  getPayment(@Param('id') id: string, @Req() req: Request) {
    return this.paymentsService.getPayment(id, { id: req.user!.id, role: req.user?.role });
  }

  @Post('payments/manual')
  @HttpCode(201)
  @Roles('PG_OWNER', 'PG_MANAGER')
  recordManualPayment(
    @Req() req: Request,
    @Body(new ZodValidationPipe(recordManualPaymentSchema)) body: unknown,
  ) {
    return this.paymentsService.recordManualPayment(
      req.user!.id,
      req.user?.role ?? '',
      recordManualPaymentSchema.parse(body),
    );
  }

  @Get('payments/:id/receipt')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  async getPaymentReceipt(@Param('id') id: string, @Req() req: Request) {
    const receiptsResult = await this.receiptsService.listForPayment(id);
    const receipt = receiptsResult.data[0];
    if (!receipt) {
      throw new NotFoundException('Receipt not found');
    }
    return this.receiptsService.getReceipt(receipt.id, {
      id: req.user!.id,
      role: req.user?.role,
    });
  }

  @Post('refunds')
  @HttpCode(201)
  @Roles('PG_OWNER')
  createRefund(
    @Req() req: Request,
    @Body(new ZodValidationPipe(createRefundSchema)) body: unknown,
  ) {
    return this.refundsService.createRefund(
      req.user!.id,
      req.user?.role ?? '',
      createRefundSchema.parse(body),
    );
  }

  @Get('payments/:id/refunds')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  listRefundsForPayment(@Param('id') id: string) {
    return this.refundsService.listForPayment(id);
  }

  @Get('receipts/:id')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  getReceipt(@Param('id') id: string, @Req() req: Request) {
    return this.receiptsService.getReceipt(id, {
      id: req.user!.id,
      role: req.user?.role,
    });
  }

  @Get('receipts/:id/pdf')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  async downloadReceiptPdf(
    @Param('id') id: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const { filename, buffer } = await this.receiptsService.getReceiptPdf(id, {
      id: req.user!.id,
      role: req.user?.role,
    });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);
  }

  @Get('refunds/:id')
  @Roles('PG_OWNER', 'PG_MANAGER', 'PG_STAFF')
  getRefund(@Param('id') id: string, @Req() req: Request) {
    return this.refundsService.getRefund(id, {
      id: req.user!.id,
      role: req.user?.role,
    });
  }
}
