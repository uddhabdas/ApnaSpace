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
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  initiatePaymentSchema,
  paymentListQuerySchema,
  stubSimulatePaymentSchema,
  submitOfflinePaymentSchema,
} from '@apnaspace/validation';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import PaymentsService from './payments.service';
import { ReceiptsService } from './receipts.service';

@ApiTags('payments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class ResidentPaymentsController {
  constructor(
    private readonly paymentsService: PaymentsService,
    private readonly receiptsService: ReceiptsService,
  ) {}

  @Post('residents/me/invoices/:invoiceId/payments')
  @HttpCode(201)
  @Roles('RESIDENT')
  initiatePayment(
    @Req() req: Request,
    @Param('invoiceId') invoiceId: string,
    @Body(new ZodValidationPipe(initiatePaymentSchema)) body: unknown,
  ) {
    return this.paymentsService.initiatePayment(
      req.user!.id,
      invoiceId,
      initiatePaymentSchema.parse(body),
    );
  }

  @Post('residents/me/invoices/:invoiceId/offline-payment')
  @HttpCode(201)
  @Roles('RESIDENT')
  submitOfflinePayment(
    @Req() req: Request,
    @Param('invoiceId') invoiceId: string,
    @Body(new ZodValidationPipe(submitOfflinePaymentSchema)) body: unknown,
  ) {
    return this.paymentsService.recordOfflinePayment(
      req.user!.id,
      invoiceId,
      submitOfflinePaymentSchema.parse(body),
    );
  }

  @Get('residents/me/payments')
  @Roles('RESIDENT')
  listMyPayments(
    @Req() req: Request,
    @Query(new ZodValidationPipe(paymentListQuerySchema)) query: unknown,
  ) {
    const parsed = paymentListQuerySchema.parse(query);
    return this.paymentsService.listMyPayments(req.user!.id, parsed);
  }

  @Get('residents/me/invoices/:invoiceId/payments')
  @Roles('RESIDENT')
  listMyInvoicePayments(
    @Req() req: Request,
    @Param('invoiceId') invoiceId: string,
    @Query(new ZodValidationPipe(paymentListQuerySchema)) query: unknown,
  ) {
    const parsed = paymentListQuerySchema.parse(query);
    return this.paymentsService.listMyPayments(req.user!.id, {
      ...parsed,
      invoiceId,
    });
  }

  @Get('residents/me/receipts/:id')
  @Roles('RESIDENT')
  getMyReceipt(@Param('id') id: string, @Req() req: Request) {
    return this.receiptsService.getReceipt(id, {
      id: req.user!.id,
      role: req.user?.role,
    });
  }

  @Get('residents/me/payments/:id')
  @Roles('RESIDENT')
  getPayment(@Param('id') id: string, @Req() req: Request) {
    return this.paymentsService.getPayment(id, { id: req.user!.id, role: req.user?.role });
  }

  @Get('residents/me/payments/:id/receipt')
  @Roles('RESIDENT')
  async getMyPaymentReceipt(@Param('id') id: string, @Req() req: Request) {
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

  @Post('residents/me/payments/:id/simulate-stub')
  @HttpCode(200)
  @Roles('RESIDENT')
  simulateStubOutcome(
    @Req() req: Request,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(stubSimulatePaymentSchema)) body: unknown,
  ) {
    const parsed = stubSimulatePaymentSchema.parse(body);
    return this.paymentsService.simulateStubOutcome(
      id,
      req.user!.id,
      parsed.outcome,
      parsed.failureReason,
    );
  }
}
