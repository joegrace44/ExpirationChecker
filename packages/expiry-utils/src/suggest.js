// suggested expiry dates for items that have no printed date (leftovers, loose fruit, something moved to the freezer).
// the numbers come from published food storage guidance (see SHELF_LIFE_DAYS) and are only a starting point:
// the user can always change the date, and the UI tells them to check the label

import { addDays, todayIn } from './dates.js';

export const LOCATIONS = Object.freeze(['fridge', 'freezer', 'cupboard', 'counter']);

export const CATEGORIES = Object.freeze([
  'dairy',
  'meat',
  'fish',
  'fruit',
  'vegetables',
  'bakery',
  'leftovers',
  'ready_meals',
  'canned',
  'dry_goods',
  'condiments',
  'drinks',
  'other',
]);

// days of shelf life by category and where the item is kept
// each figure is taken from published storage guidance, picking the cautious end of the range for the most perishable food in the category, so a suggestion errs early
// freezer times are for quality only (USDA) and never longer than the 6 months the FSAI recommends

// sources (full references in the README):
// [FSAI] Food Safety Authority of Ireland, "storing food safely": leftovers 2-3 days in the fridge, freezer food generally no longer than 6 months
// [USDA] foodsafety.gov, "cold food storage chart"
// [NDSU] NDSU Extension, "food storage guide answers the question" (FN579, 2023)
// [HGIC] Clemson HGIC, "food storage" fact sheet
// [UNL] University of Nebraska-Lincoln Extension, "food storage"
export const SHELF_LIFE_DAYS = Object.freeze({
  // milk 5 days in the fridge, 3 months frozen [NDSU]
  dairy: { fridge: 5, freezer: 90 },
  // mince and raw poultry 1-2 days (steaks 3-5); mince 3-4 months frozen [USDA]
  meat: { fridge: 2, freezer: 120 },
  // fatty fish 1-3 days in the fridge, 2-3 months frozen [USDA]
  fish: { fridge: 2, freezer: 60 },
  // berries 2-3 days, bananas 3 days in the fridge [NDSU, UNL]; tomatoes ripe then 7 days, apples 3 weeks on the counter [UNL]; bananas 2-3 months frozen [UNL]
  fruit: { fridge: 3, counter: 5, freezer: 60 },
  // leaf lettuce 3-7 days in the fridge, potatoes 1 month at room temperature, most vegetables 10-12 months frozen, capped at 6 months [UNL, FSAI]
  vegetables: { fridge: 5, counter: 5, freezer: 180 },
  // bread 3-7 days at room temperature, 3 months frozen [HGIC]
  bakery: { counter: 3, cupboard: 3, freezer: 90 },
  // leftovers 2-3 days [FSAI]; cooked leftovers 2-6 months frozen [USDA]
  leftovers: { fridge: 3, freezer: 60 },
  // pizza and cooked dishes 3-4 days, 1-2 months frozen [USDA]
  ready_meals: { fridge: 3, freezer: 30 },
  // canned fruit, juices and tomatoes 12-18 months; canned meat and veg 2-5 years [HGIC]
  canned: { cupboard: 365 },
  // white flour 6-12 months, rice 1 year, pasta 1-2 years [NDSU, HGIC]
  dry_goods: { cupboard: 180 },
  // opened mayonnaise 2 months in the fridge; unopened mayonnaise 3-6 months [NDSU]
  condiments: { fridge: 60, cupboard: 90 },
  // canned and bottled juice 12-18 months [HGIC]
  // none of the sources above give a figure for opened juice in the fridge; 5 days is the low end of what's commonly quoted
  drinks: { fridge: 5, cupboard: 365 },
  other: {},
});

// used when a category has no figure for that location: the shortest figure above for that location
export const LOCATION_DEFAULT_DAYS = Object.freeze({ fridge: 2, freezer: 30, cupboard: 3, counter: 3 });

// used when there is no category or location to go on: the shortest figure above
export const FALLBACK_DAYS = 2;

// suggest an expiry date
// @param {{category?: string, location?: string, from?: string}} options
// from: the date the item was bought or opened (defaults to today, UTC)
// @returns {{expiryDate: string, days: number, basis: 'category' | 'location' | 'default'}}
export function suggestExpiryDate({ category = 'other', location, from } = {}) {
  if (!CATEGORIES.includes(category)) {
    throw new RangeError(`Unknown category "${category}". Use one of: ${CATEGORIES.join(', ')}.`);
  }
  if (location !== undefined && !LOCATIONS.includes(location)) {
    throw new RangeError(`Unknown location "${location}". Use one of: ${LOCATIONS.join(', ')}.`);
  }
  const start = from ?? todayIn('UTC');

  let days = FALLBACK_DAYS;
  let basis = 'default';
  const byCategory = SHELF_LIFE_DAYS[category];
  if (location && byCategory[location] !== undefined) {
    days = byCategory[location];
    basis = 'category';
  } else if (!location && Object.keys(byCategory).length > 0) {
    // no location given: use the shortest figure, to be safe
    days = Math.min(...Object.values(byCategory));
    basis = 'category';
  } else if (location) {
    days = LOCATION_DEFAULT_DAYS[location];
    basis = 'location';
  }
  return { expiryDate: addDays(start, days), days, basis };
}
