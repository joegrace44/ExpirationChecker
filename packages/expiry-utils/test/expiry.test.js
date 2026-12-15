import {
  STATUS,
  daysUntilExpiry,
  describeExpiry,
  getExpiryStatus,
  groupByExpiryDay,
  sortByUrgency,
  summarise,
} from '../src/index.js';

const today = '2026-12-15';

describe('daysUntilExpiry', () => {
  test('counts whole days, negative once expired', () => {
    expect(daysUntilExpiry('2026-12-15', { today })).toBe(0);
    expect(daysUntilExpiry('2026-12-16', { today })).toBe(1);
    expect(daysUntilExpiry('2026-12-14', { today })).toBe(-1);
    expect(daysUntilExpiry('2027-01-15', { today })).toBe(31);
  });
});

describe('getExpiryStatus', () => {
  test('expired, expiring soon or fresh with the default 3-day window', () => {
    expect(getExpiryStatus('2026-12-14', { today })).toBe(STATUS.EXPIRED);
    expect(getExpiryStatus('2026-12-15', { today })).toBe(STATUS.EXPIRING_SOON);
    expect(getExpiryStatus('2026-12-18', { today })).toBe(STATUS.EXPIRING_SOON);
    expect(getExpiryStatus('2026-12-19', { today })).toBe(STATUS.FRESH);
  });
});

describe('describeExpiry', () => {
  test('describes the expiry in plain words', () => {
    expect(describeExpiry('2026-12-10', { today })).toBe('Expired 5 days ago');
    expect(describeExpiry('2026-12-14', { today })).toBe('Expired yesterday');
    expect(describeExpiry('2026-12-15', { today })).toBe('Expires today');
    expect(describeExpiry('2026-12-16', { today })).toBe('Expires tomorrow');
    expect(describeExpiry('2026-12-25', { today })).toBe('Expires in 10 days');
  });
});

const pantry = [
  { id: 1, name: 'Yoghurt', location: 'fridge', category: 'dairy', expiryDate: '2026-12-20' },
  { id: 2, name: 'chicken', location: 'fridge', category: 'meat', expiryDate: '2026-12-15' },
  { id: 3, name: 'Peas', location: 'freezer', category: 'vegetables', expiryDate: '2027-06-01' },
  { id: 4, name: 'Bread', location: 'counter', category: 'bakery', expiryDate: '2026-12-13' },
  { id: 5, name: 'Apples', location: 'counter', category: 'fruit', expiryDate: '2026-12-15' },
];

describe('sortByUrgency', () => {
  test('most overdue first, then by date, then by name (ignoring case)', () => {
    expect(sortByUrgency(pantry).map((item) => item.name)).toEqual([
      'Bread',
      'Apples',
      'chicken',
      'Yoghurt',
      'Peas',
    ]);
  });
});

describe('summarise', () => {
  test('counts by status, location and category', () => {
    const summary = summarise(pantry, { today });
    expect(summary).toMatchObject({ total: 5, expired: 1, expiringSoon: 2, fresh: 2 });
    expect(summary.byLocation.fridge).toEqual({ total: 2, expired: 0, expiringSoon: 1, fresh: 1 });
    expect(summary.byLocation.counter).toEqual({ total: 2, expired: 1, expiringSoon: 1, fresh: 0 });
    expect(summary.byCategory.meat.expiringSoon).toBe(1);
  });
});

describe('groupByExpiryDay', () => {
  test('places items on a 14-day timeline', () => {
    const { overdue, days, later } = groupByExpiryDay(pantry, { today });
    expect(overdue.map((item) => item.name)).toEqual(['Bread']);
    expect(days).toHaveLength(14);
    expect(days[0]).toMatchObject({ date: '2026-12-15', offset: 0 });
    expect(days[0].items.map((item) => item.name)).toEqual(['Apples', 'chicken']);
    expect(days[5].items.map((item) => item.name)).toEqual(['Yoghurt']);
    expect(later).toBe(1);
  });
});
