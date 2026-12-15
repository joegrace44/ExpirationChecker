import { addDays, fromDayNumber, isValidDate, toDayNumber } from '../src/index.js';

describe('toDayNumber / fromDayNumber', () => {
  test('round-trips a date', () => {
    expect(fromDayNumber(toDayNumber('2026-12-15'))).toBe('2026-12-15');
  });

  test('handles leap years', () => {
    expect(isValidDate('2028-02-29')).toBe(true);
    expect(isValidDate('2027-02-29')).toBe(false);
  });
});

describe('addDays', () => {
  test('crosses month and year boundaries', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
});
