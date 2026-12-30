import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@apnaspace/database';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { buildReceiptPdfBuffer } from './pdf-receipt';

@Injectable()
export class ReceiptsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async generateReceipt(
    tx: Prisma.TransactionClient,
    input: {
      tenantId: string;
      paymentId: string;
      invoiceId?: string;
      residentId?: string;
      propertyId?: string;
      amountPaise: number;
      method?: string;
      paymentDate?: Date;
      createdById?: string;
    },
  ) {
    const paymentDate = input.paymentDate ?? new Date();

    await tx.tenantReceiptSequence.upsert({
      where: { tenantId: input.tenantId },
      create: { tenantId: input.tenantId, nextValue: 1 },
      update: {},
    });
    const row = await tx.tenantReceiptSequence.update({
      where: { tenantId: input.tenantId },
      data: { nextValue: { increment: 1 } },
    });
    const next = row.nextValue - 1;

    const yyyymm = paymentDate.toISOString().slice(0, 7).replace('-', '');
    const receiptNumber = `RCPT-${yyyymm}-${String(next).padStart(5, '0')}`;

    const receipt = await tx.receipt.create({
      data: {
        tenantId: input.tenantId,
        paymentId: input.paymentId,
        invoiceId: input.invoiceId,
        residentId: input.residentId,
        propertyId: input.propertyId,
        number: receiptNumber,
        amountPaise: input.amountPaise,
        method: input.method as Prisma.ReceiptCreateInput['method'],
        paymentDate,
        status: 'ISSUED',
        createdById: input.createdById,
      },
    });

    await this.audit.log({
      action: 'RECEIPT_GENERATED',
      entityType: 'receipt',
      entityId: receipt.id,
      metadata: {
        receiptNumber,
        amountPaise: input.amountPaise,
        paymentId: input.paymentId,
      },
    });

    return receipt;
  }

  async getReceipt(id: string, viewer?: { id: string; role?: string }) {
    const receipt = await this.prisma.db.receipt.findFirst({
      where: { id },
      include: {
        payment: true,
        invoice: true,
        resident: { include: { profile: true } },
        property: true,
      },
    });
    if (!receipt) throw new NotFoundException('Receipt not found');

    if (viewer?.role === 'RESIDENT') {
      if (!receipt.resident || receipt.resident.userId !== viewer.id) {
        throw new ForbiddenException();
      }
    }

    return { success: true, data: this.sanitize(receipt) };
  }

  async getReceiptPdf(
    id: string,
    viewer?: { id: string; role?: string },
  ): Promise<{ filename: string; buffer: Buffer }> {
    const receipt = await this.prisma.db.receipt.findFirst({
      where: { id },
      include: {
        payment: true,
        invoice: true,
        resident: { include: { profile: true } },
        property: true,
      },
    });
    if (!receipt) throw new NotFoundException('Receipt not found');

    if (viewer?.role === 'RESIDENT') {
      if (!receipt.resident || receipt.resident.userId !== viewer.id) {
        throw new ForbiddenException();
      }
    }

    const buffer = buildReceiptPdfBuffer({
      receiptNumber: receipt.number,
      paymentDate: new Date(receipt.paymentDate).toLocaleDateString('en-IN'),
      residentName: receipt.resident?.profile?.fullName || 'Resident',
      propertyName: receipt.property?.name || 'ApnaSpace PG',
      invoiceNumber: receipt.invoice?.number || receipt.invoiceId || 'N/A',
      method: String(receipt.method || receipt.payment?.method || 'ONLINE'),
      amountInr: (receipt.amountPaise / 100).toFixed(2),
      status: String(receipt.status),
    });

    return {
      filename: `${receipt.number}.pdf`,
      buffer,
    };
  }

  async listForPayment(paymentId: string) {
    const receipts = await this.prisma.db.receipt.findMany({
      where: { paymentId },
      orderBy: { createdAt: 'desc' },
    });
    return { success: true, data: receipts.map((r) => this.sanitize(r)) };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private sanitize(receipt: any) {
    return {
      ...receipt,
      invoiceNumber: receipt.invoice?.number ?? null,
      residentName: receipt.resident?.profile?.fullName ?? null,
      propertyName:
        receipt.property?.displayName ?? receipt.property?.name ?? null,
    };
  }
}
