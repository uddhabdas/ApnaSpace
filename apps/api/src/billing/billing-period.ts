/** Calendar-month billing helpers. All money stays in integer paise elsewhere. */

export type BillingPeriod = {
  periodStart: Date;
  periodEnd: Date;
  dueDate: Date;
};

function utcDate(y: number, m0: number, d: number): Date {
  return new Date(Date.UTC(y, m0, d, 0, 0, 0, 0));
}

function daysInMonth(y: number, m0: number): number {
  return new Date(Date.UTC(y, m0 + 1, 0)).getUTCDate();
}

/** Clamp billing day into the month (1–28 recommended; 29–31 → last day). */
export function clampBillingDay(year: number, month0: number, billingDay: number): number {
  const dim = daysInMonth(year, month0);
  const day = Math.min(Math.max(1, billingDay), 28);
  return Math.min(day, dim);
}

/**
 * Period containing `asOf`, starting on tenant billingDay.
 * Example billingDay=1 → [2026-09-01, 2026-09-30] for asOf in September.
 */
export function periodContaining(asOf: Date, billingDay: number): BillingPeriod {
  const y = asOf.getUTCFullYear();
  const m = asOf.getUTCMonth();
  const startDay = clampBillingDay(y, m, billingDay);
  const periodStart = utcDate(y, m, startDay);

  let endY = y;
  let endM = m + 1;
  if (endM > 11) {
    endM = 0;
    endY += 1;
  }
  const nextStartDay = clampBillingDay(endY, endM, billingDay);
  const nextStart = utcDate(endY, endM, nextStartDay);
  const periodEnd = new Date(nextStart.getTime() - 24 * 60 * 60 * 1000);
  periodEnd.setUTCHours(23, 59, 59, 999);

  return { periodStart, periodEnd, dueDate: periodStart };
}

export function daysInclusive(start: Date, end: Date): number {
  const s = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate());
  const e = Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate());
  return Math.floor((e - s) / (24 * 60 * 60 * 1000)) + 1;
}

/** Prorate rent for [occupyFrom, periodEnd] within [periodStart, periodEnd]. */
export function prorateRentPaise(params: {
  rentPaise: number;
  periodStart: Date;
  periodEnd: Date;
  occupyFrom: Date;
}): { amountPaise: number; daysCharged: number; daysInPeriod: number } {
  const occupy = params.occupyFrom > params.periodStart ? params.occupyFrom : params.periodStart;
  if (occupy > params.periodEnd) {
    return { amountPaise: 0, daysCharged: 0, daysInPeriod: daysInclusive(params.periodStart, params.periodEnd) };
  }
  const daysInPeriod = daysInclusive(params.periodStart, params.periodEnd);
  const daysCharged = daysInclusive(occupy, params.periodEnd);
  const amountPaise = Math.round((params.rentPaise * daysCharged) / daysInPeriod);
  return { amountPaise, daysCharged, daysInPeriod };
}

export function periodIdempotencyKey(stayId: string, periodStart: Date, periodEnd: Date): string {
  const s = periodStart.toISOString().slice(0, 10);
  const e = periodEnd.toISOString().slice(0, 10);
  return `rent:${stayId}:${s}:${e}`;
}
