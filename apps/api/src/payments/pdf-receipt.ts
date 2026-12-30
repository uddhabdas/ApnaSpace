export type ReceiptPdfData = {
  receiptNumber: string;
  paymentDate: string;
  residentName: string;
  propertyName: string;
  invoiceNumber: string;
  method: string;
  amountInr: string;
  status: string;
};

function escapePdfText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

/**
 * Generates a minimal, spec-compliant PDF 1.4 rent receipt buffer without external dependencies.
 */
export function buildReceiptPdfBuffer(data: ReceiptPdfData): Buffer {
  const lines = [
    { text: 'APNA SPACE - OFFICIAL RENT RECEIPT', size: 16, y: 750 },
    { text: `Receipt No: ${data.receiptNumber}`, size: 11, y: 715 },
    { text: `Payment Date: ${data.paymentDate}`, size: 11, y: 695 },
    { text: `Status: ${data.status}`, size: 11, y: 675 },
    { text: '------------------------------------------------------------', size: 10, y: 655 },
    { text: `Resident: ${data.residentName}`, size: 11, y: 630 },
    { text: `Property: ${data.propertyName}`, size: 11, y: 610 },
    { text: `Invoice Ref: ${data.invoiceNumber}`, size: 11, y: 590 },
    { text: `Payment Method: ${data.method}`, size: 11, y: 570 },
    { text: '------------------------------------------------------------', size: 10, y: 550 },
    { text: `Total Amount Paid: INR ${data.amountInr}`, size: 14, y: 520 },
    { text: 'This is a computer-generated receipt and requires no signature.', size: 9, y: 470 },
  ];

  const streamOps = lines
    .map(
      (l) =>
        `BT /F1 ${l.size} Tf 50 ${l.y} Td (${escapePdfText(l.text)}) Tj ET`,
    )
    .join('\n');

  const objects: string[] = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj',
    `4 0 obj << /Length ${Buffer.byteLength(streamOps, 'utf8')} >> stream\n${streamOps}\nendstream endobj`,
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj + '\n';
  }

  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, 'utf8');
}
