import {
  clampBillingDay,
  daysInclusive,
  periodContaining,
  periodIdempotencyKey,
  prorateRentPaise,
} from '../src/billing/billing-period';

describe('billing period helpers', () => {
  it('builds a calendar month period for billingDay=1', () => {
    const period = periodContaining(new Date(Date.UTC(2026, 8, 15)), 1);
    expect(period.periodStart.toISOString().slice(0, 10)).toBe('2026-09-01');
    expect(period.periodEnd.toISOString().slice(0, 10)).toBe('2026-09-30');
    expect(period.dueDate.toISOString().slice(0, 10)).toBe('2026-09-01');
  });

  it('clamps billing day into the month', () => {
    expect(clampBillingDay(2026, 1, 31)).toBe(28);
    expect(clampBillingDay(2026, 0, 1)).toBe(1);
  });

  it('prorates rent for mid-period occupy', () => {
    const periodStart = new Date(Date.UTC(2026, 8, 1));
    const periodEnd = new Date(Date.UTC(2026, 8, 30, 23, 59, 59, 999));
    const occupyFrom = new Date(Date.UTC(2026, 8, 16));
    const result = prorateRentPaise({
      rentPaise: 30000,
      periodStart,
      periodEnd,
      occupyFrom,
    });
    expect(result.daysInPeriod).toBe(30);
    expect(result.daysCharged).toBe(15);
    expect(result.amountPaise).toBe(15000);
  });

  it('charges full rent when occupyFrom is on period start', () => {
    const periodStart = new Date(Date.UTC(2026, 8, 1));
    const periodEnd = new Date(Date.UTC(2026, 8, 30, 23, 59, 59, 999));
    const result = prorateRentPaise({
      rentPaise: 10000,
      periodStart,
      periodEnd,
      occupyFrom: periodStart,
    });
    expect(result.amountPaise).toBe(10000);
    expect(result.daysCharged).toBe(daysInclusive(periodStart, periodEnd));
  });

  it('builds a stable stay+period idempotency key', () => {
    const key = periodIdempotencyKey(
      'stay-1',
      new Date(Date.UTC(2026, 8, 1)),
      new Date(Date.UTC(2026, 8, 30)),
    );
    expect(key).toBe('rent:stay-1:2026-09-01:2026-09-30');
  });
});
