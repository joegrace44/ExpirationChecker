// expiry status, urgency sorting and dashboard summaries.

// items are plain objects with at least { expiryDate: "YYYY-MM-DD" }.
// they may also have name, location, category and id, which are used for sorting and grouping.
// every function takes an optional { today } so results are predictable in tests and correct for the user's time zone

import { fromDayNumber, todayIn, toDayNumber } from './dates.js';

export const STATUS = Object.freeze({
  EXPIRED: 'expired',
  EXPIRING_SOON: 'expiring_soon',
  FRESH: 'fresh',
});

export const STATUS_LABELS = Object.freeze({
  expired: 'Expired',
  expiring_soon: 'Expiring soon',
  fresh: 'Fresh',
});

// an item counts as "expiring soon" from this many days before its date
export const DEFAULT_SOON_DAYS = 3;

function todayNumber(today) {
  return toDayNumber(today === undefined ? todayIn('UTC') : today);
}

function checkSoonDays(soonDays) {
  if (!Number.isInteger(soonDays) || soonDays < 0) {
    throw new RangeError('soonDays must be a whole number of days, 0 or more.');
  }
}

// days left until the expiry date: 0 means it expires today, negative means
// it has already expired
export function daysUntilExpiry(expiryDate, { today } = {}) {
  return toDayNumber(expiryDate) - todayNumber(today);
}

// "expired", "expiring_soon" or "fresh"
export function getExpiryStatus(expiryDate, { today, soonDays = DEFAULT_SOON_DAYS } = {}) {
  checkSoonDays(soonDays);
  const days = daysUntilExpiry(expiryDate, { today });
  if (days < 0) return STATUS.EXPIRED;
  if (days <= soonDays) return STATUS.EXPIRING_SOON;
  return STATUS.FRESH;
}

// a short sentence for the UI and alert emails, e.g. "Expires tomorrow"
export function describeExpiry(expiryDate, { today } = {}) {
  const days = daysUntilExpiry(expiryDate, { today });
  if (days < -1) return `Expired ${-days} days ago`;
  if (days === -1) return 'Expired yesterday';
  if (days === 0) return 'Expires today';
  if (days === 1) return 'Expires tomorrow';
  return `Expires in ${days} days`;
}

// return a copy of the item with its computed expiry fields added
export function withExpiryInfo(item, { today, soonDays = DEFAULT_SOON_DAYS } = {}) {
  const status = getExpiryStatus(item.expiryDate, { today, soonDays });
  return {
    ...item,
    daysUntilExpiry: daysUntilExpiry(item.expiryDate, { today }),
    status,
    statusLabel: STATUS_LABELS[status],
    expiryText: describeExpiry(item.expiryDate, { today }),
  };
}

function safeDayNumber(item) {
  try {
    return toDayNumber(item.expiryDate);
  } catch {
    return Number.POSITIVE_INFINITY; // items without a valid date go last
  }
}

// most urgent first: the longest-expired items, then today, tomorrow and so on.
// ties are broken by name, then id, so the order never jumps around.
// does not change the input array
export function sortByUrgency(items) {
  return [...items].sort((a, b) => {
    const byDate = safeDayNumber(a) - safeDayNumber(b);
    if (byDate !== 0 && !Number.isNaN(byDate)) return byDate;
    const byName = String(a.name ?? '').localeCompare(String(b.name ?? ''), undefined, {
      sensitivity: 'base',
    });
    if (byName !== 0) return byName;
    return String(a.id ?? '').localeCompare(String(b.id ?? ''), undefined, { numeric: true });
  });
}

function emptyCounts() {
  return { total: 0, expired: 0, expiringSoon: 0, fresh: 0 };
}

function count(counts, status) {
  counts.total += 1;
  if (status === STATUS.EXPIRED) counts.expired += 1;
  else if (status === STATUS.EXPIRING_SOON) counts.expiringSoon += 1;
  else counts.fresh += 1;
}

// counts for the dashboard: overall, per location and per category, plus the next item that is about to expire (not counting ones already expired)
export function summarise(items, { today, soonDays = DEFAULT_SOON_DAYS } = {}) {
  checkSoonDays(soonDays);
  const summary = { ...emptyCounts(), byLocation: {}, byCategory: {}, nextToExpire: null };
  for (const item of items) {
    const status = getExpiryStatus(item.expiryDate, { today, soonDays });
    count(summary, status);
    const location = item.location ?? 'unknown';
    const category = item.category ?? 'other';
    summary.byLocation[location] ??= emptyCounts();
    summary.byCategory[category] ??= emptyCounts();
    count(summary.byLocation[location], status);
    count(summary.byCategory[category], status);
  }
  const upcoming = sortByUrgency(items).find((item) => daysUntilExpiry(item.expiryDate, { today }) >= 0);
  summary.nextToExpire = upcoming ? withExpiryInfo(upcoming, { today, soonDays }) : null;
  return summary;
}

// items that are expired or expiring soon, most urgent first.
// this is the list the daily email alert and the "Use these first" panel are built from
export function itemsNeedingAttention(items, { today, soonDays = DEFAULT_SOON_DAYS } = {}) {
  return sortByUrgency(items)
    .map((item) => withExpiryInfo(item, { today, soonDays }))
    .filter((item) => item.status !== STATUS.FRESH);
}

// group items onto a day-by-day timeline for the next `days` days (today first).
// already-expired items are collected separately in `overdue`; items further out are counted in `later`
export function groupByExpiryDay(items, { today, days = 14 } = {}) {
  if (!Number.isInteger(days) || days < 1) {
    throw new RangeError('days must be a whole number, 1 or more.');
  }
  const start = todayNumber(today);
  const timeline = Array.from({ length: days }, (_, offset) => ({
    date: fromDayNumber(start + offset),
    offset,
    items: [],
  }));
  const overdue = [];
  let later = 0;
  for (const item of sortByUrgency(items)) {
    const offset = toDayNumber(item.expiryDate) - start;
    if (offset < 0) overdue.push(item);
    else if (offset < days) timeline[offset].items.push(item);
    else later += 1;
  }
  return { overdue, days: timeline, later };
}
