import { Injectable } from '@nestjs/common';
import type { ExportRangeInput } from '@apnaspace/validation';
import { PrismaService } from '../prisma/prisma.service';
import { TenantContext } from '../tenant/tenant-context';

function escapeCsv(value: string | number | null | undefined): string {
  const s = value == null ? '' : String(value);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function splitGst(totalPaise: number, rateBps: number) {
  const taxable = Math.round((totalPaise * 10000) / (10000 + rateBps));
  const gst = totalPaise - taxable;
  const half = Math.round(gst / 2);
  return { taxablePaise: taxable, cgstPaise: half, sgstPaise: gst - half };
}

@Injectable()
export class AccountingExportsService {
  constructor(private readonly prisma: PrismaService) {}

  async gstInvoicesCsv(range: ExportRangeInput): Promise<string> {
    const tenantId = TenantContext.requireTenantId();
    const settings = await this.prisma.raw.tenantSettings.findUnique({ where: { tenantId } });
    const rateBps = settings?.defaultGstRateBps ?? 1800;
    const sac = settings?.defaultSacCode ?? '996311';
    const gstin = settings?.gstin ?? '';
    const legalName = settings?.legalName ?? '';

    const invoices = await this.prisma.db.invoice.findMany({
      where: {
        status: { in: ['ISSUED', 'PARTIALLY_PAID', 'PAID'] },
        issuedAt: { gte: range.from, lte: range.to },
      },
      include: { stay: { include: { resident: { include: { profile: true } } } } },
      orderBy: { issuedAt: 'asc' },
    });

    const header = [
      'InvoiceNumber',
      'IssuedAt',
      'ResidentName',
      'GSTIN',
      'LegalName',
      'SAC',
      'TaxableAmountPaise',
      'CGSTPaise',
      'SGSTPaise',
      'TotalPaise',
      'Status',
    ].join(',');

    const rows = invoices.map((inv) => {
      const gst = splitGst(inv.totalPaise, rateBps);
      const residentName = inv.stay?.resident?.profile?.fullName ?? '';
      return [
        escapeCsv(inv.number),
        escapeCsv(inv.issuedAt?.toISOString() ?? ''),
        escapeCsv(residentName),
        escapeCsv(gstin),
        escapeCsv(legalName),
        escapeCsv(sac),
        gst.taxablePaise,
        gst.cgstPaise,
        gst.sgstPaise,
        inv.totalPaise,
        escapeCsv(inv.status),
      ].join(',');
    });

    return [header, ...rows].join('\n');
  }

  async tallyPaymentsCsv(range: ExportRangeInput): Promise<string> {
    const payments = await this.prisma.db.payment.findMany({
      where: {
        status: 'SUCCESS',
        receivedAt: { gte: range.from, lte: range.to },
      },
      include: { invoice: { select: { number: true } } },
      orderBy: { receivedAt: 'asc' },
    });

    const header = [
      'Date',
      'VoucherType',
      'InvoiceNumber',
      'AmountPaise',
      'AmountRupees',
      'UTR',
      'Provider',
      'Method',
    ].join(',');

    const rows = payments.map((p) =>
      [
        escapeCsv(p.receivedAt?.toISOString().slice(0, 10) ?? ''),
        'Receipt',
        escapeCsv(p.invoice?.number ?? ''),
        p.amountPaise,
        (p.amountPaise / 100).toFixed(2),
        escapeCsv(p.utr ?? p.reference ?? ''),
        escapeCsv(p.provider ?? ''),
        escapeCsv(p.method ?? ''),
      ].join(','),
    );

    return [header, ...rows].join('\n');
  }
}