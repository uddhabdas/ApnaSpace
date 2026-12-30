import { APP_CONFIG } from './config';

export function formatCurrency(amountRupees: number | null | undefined): string {
  const val = Number.isFinite(amountRupees) ? Number(amountRupees) : 0;
  return new Intl.NumberFormat(APP_CONFIG.locale, {
    style: 'currency',
    currency: APP_CONFIG.currency,
    maximumFractionDigits: 0,
  }).format(val);
}

export function formatCurrencyFromPaise(paise: number | null | undefined): string {
  return formatCurrency(Math.round((paise || 0) / 100));
}

export function formatNumber(value: number | null | undefined): string {
  const val = Number.isFinite(value) ? Number(value) : 0;
  return new Intl.NumberFormat(APP_CONFIG.locale).format(val);
}

export function formatPercentage(value: number | null | undefined, decimals = 0): string {
  const val = Number.isFinite(value) ? Number(value) : 0;
  return `${val.toFixed(decimals)}%`;
}

export function formatDate(
  dateInput: string | Date | null | undefined,
  fallback = '—',
): string {
  if (!dateInput) return fallback;
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return fallback;
  return d.toLocaleDateString(APP_CONFIG.locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(
  dateInput: string | Date | null | undefined,
  fallback = '—',
): string {
  if (!dateInput) return fallback;
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return fallback;
  return d.toLocaleString(APP_CONFIG.locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
