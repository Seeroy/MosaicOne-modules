export function nextRenewal(date: string, months: number, anchor: number): string {
  const end = new Date(`${date}T00:00:00Z`);
  end.setUTCDate(1);
  end.setUTCMonth(end.getUTCMonth() + months + 1, 0);
  end.setUTCDate(Math.min(anchor, end.getUTCDate()));
  return end.toISOString().slice(0, 10);
}

const DAY_MS = 86_400_000;
const DAYS_PER_MONTH = 30.4375;

function utcDay(date: string): number {
  return Date.parse(`${date}T00:00:00Z`);
}

export function addDays(date: string, days: number): string {
  return new Date(utcDay(date) + days * DAY_MS).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((utcDay(to) - utcDay(from)) / DAY_MS);
}

/** the day a trial ends, a balance runs out or the next charge comes */
export function dueOn(row: {
  trial_until: string | null;
  next_on: string;
  amount: number;
  balance: number | null;
}): string {
  if (row.balance === null) return row.trial_until ?? row.next_on;
  return addDays(row.next_on, Math.floor(row.balance / row.amount));
}

export function remainingBalance(
  amount: number,
  balance: number,
  from: string,
  to: string,
): number {
  const elapsed = Math.max(0, (utcDay(to) - utcDay(from)) / DAY_MS);
  return Math.max(0, balance - amount * elapsed);
}

/** the charge after `count` more periods; a trial hands its day over to the first charge */
export function advance(
  row: {
    trial_until: string | null;
    next_on: string;
    amount: number;
    balance: number | null;
    interval_months: number;
    anchor_day: number;
  },
  count: number,
): string {
  const anchor = row.trial_until ? Number(row.trial_until.slice(-2)) : row.anchor_day;
  let day = dueOn(row);
  for (let step = 0; step < count; step += 1) day = nextRenewal(day, row.interval_months, anchor);
  return day;
}

/** the price of one month, not rounded: a daily balance counts 30.4375 days */
export function monthlyCost(row: { amount: number; interval_months: number }): number {
  if (row.interval_months === -1) return row.amount * DAYS_PER_MONTH;
  return row.interval_months > 0 ? row.amount / row.interval_months : 0;
}

/** how far the way from the last charge to the next one is gone, from 0 to 1 */
export function progressOf(
  row: {
    trial_until: string | null;
    next_on: string;
    amount: number;
    balance: number | null;
    interval_months: number;
    anchor_day: number;
  },
  today: string,
): number {
  const end = dueOn(row);
  let start: string;
  if (row.balance !== null || row.trial_until) {
    // a balance and a trial have no earlier charge: they run from the day they were set
    start = row.balance !== null ? row.next_on : addDays(end, -30);
  } else if (row.interval_months > 0) {
    start = nextRenewal(end, -row.interval_months, row.anchor_day);
  } else {
    start = addDays(end, -30);
  }
  const span = daysBetween(start, end);
  if (span <= 0) return 1;
  return Math.min(1, Math.max(0, daysBetween(start, today) / span));
}
