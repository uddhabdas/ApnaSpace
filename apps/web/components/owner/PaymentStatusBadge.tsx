import React from 'react';
import { Badge, type BadgeVariant } from '@/components/ui/Badge';

const STATUS_MAP: Record<string, { label: string; variant: BadgeVariant }> = {
  PAID: { label: 'Paid', variant: 'success' },
  SUCCESS: { label: 'Paid', variant: 'success' },
  COMPLETED: { label: 'Paid', variant: 'success' },
  PENDING: { label: 'Pending', variant: 'warning' },
  ISSUED: { label: 'Pending', variant: 'warning' },
  PARTIALLY_PAID: { label: 'Partial', variant: 'info' },
  OVERDUE: { label: 'Overdue', variant: 'danger' },
  FAILED: { label: 'Failed', variant: 'danger' },
  CANCELLED: { label: 'Cancelled', variant: 'neutral' },
};

export function PaymentStatusBadge({ status }: { status?: string | null }) {
  const key = (status || 'PENDING').toUpperCase();
  const config = STATUS_MAP[key] || { label: status || 'Pending', variant: 'neutral' as const };
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
