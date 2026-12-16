// display names for the values the API uses
import { CATEGORIES, LOCATIONS } from '@expiration-check/expiry-utils';

export const LOCATION_INFO = {
  fridge: { label: 'Fridge' },
  freezer: { label: 'Freezer' },
  cupboard: { label: 'Cupboard' },
  counter: { label: 'Counter' },
};

export const CATEGORY_LABELS = {
  dairy: 'Dairy',
  meat: 'Meat',
  fish: 'Fish',
  fruit: 'Fruit',
  vegetables: 'Vegetables',
  bakery: 'Bakery',
  leftovers: 'Leftovers',
  ready_meals: 'Ready meals',
  canned: 'Canned food',
  dry_goods: 'Dry goods',
  condiments: 'Sauces and condiments',
  drinks: 'Drinks',
  other: 'Other',
};

// status names shown to the user
export const STATUS_INFO = {
  expired: { label: 'Expired' },
  expiring_soon: { label: 'Expiring soon' },
  fresh: { label: 'Fresh' },
};

export { CATEGORIES, LOCATIONS };

// "2026-12-15" -> "15 Dec 2026" (date-only, so no time-zone shift)
export function formatDate(iso, options = { day: 'numeric', month: 'short', year: 'numeric' }) {
  const [year, month, day] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat('en-IE', { ...options, timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, day)));
}
