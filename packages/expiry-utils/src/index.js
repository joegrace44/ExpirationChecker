// @expiration-check/expiry-utils

// the expiry logic shared by the Expiration Check API and React front-end:
// days until expiry, status, urgency order, dashboard counts, a 14-day
// timeline and suggested expiry dates.

//   import { withExpiryInfo, summarise } from '@expiration-check/expiry-utils';
//   withExpiryInfo({ name: 'Milk', expiryDate: '2026-12-17' }, { today: '2026-12-15' });
//   // -> { ..., daysUntilExpiry: 2, status: 'expiring_soon', expiryText: 'Expires in 2 days' }

export { addDays, fromDayNumber, isValidDate, toDayNumber, todayIn } from './dates.js';
export {
  DEFAULT_SOON_DAYS,
  STATUS,
  STATUS_LABELS,
  daysUntilExpiry,
  describeExpiry,
  getExpiryStatus,
  groupByExpiryDay,
  itemsNeedingAttention,
  sortByUrgency,
  summarise,
  withExpiryInfo,
} from './expiry.js';
export {
  CATEGORIES,
  FALLBACK_DAYS,
  LOCATIONS,
  LOCATION_DEFAULT_DAYS,
  SHELF_LIFE_DAYS,
  suggestExpiryDate,
} from './suggest.js';

export const VERSION = '1.0.0';
