import { suggestExpiryDate } from '../src/index.js';

const from = '2026-12-15';

describe('suggestExpiryDate', () => {
  test('uses the figure for the category and location', () => {
    expect(suggestExpiryDate({ category: 'dairy', location: 'fridge', from })).toEqual({
      expiryDate: '2026-12-20',
      days: 5,
      basis: 'category',
    });
    expect(suggestExpiryDate({ category: 'meat', location: 'freezer', from }).days).toBe(120);
  });

  test('falls back to 2 days with no information', () => {
    expect(suggestExpiryDate({ from })).toEqual({ expiryDate: '2026-12-17', days: 2, basis: 'default' });
  });
});
