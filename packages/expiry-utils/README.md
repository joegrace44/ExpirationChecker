# @expiration-check/expiry-utils

The expiry-date logic behind Expiration Check, shared by the Node.js API and the React front-end. It has no dependencies and ships as both CommonJS (`require`) and an ES module (`import`).

```js
import { withExpiryInfo, summarise, suggestExpiryDate } from '@expiration-check/expiry-utils';

withExpiryInfo({ name: 'Milk', expiryDate: '2026-12-17' }, { today: '2026-12-15' });
// { name: 'Milk', expiryDate: '2026-12-17', daysUntilExpiry: 2,
//   status: 'expiring_soon', statusLabel: 'Expiring soon', expiryText: 'Expires in 2 days' }

suggestExpiryDate({ category: 'dairy', location: 'fridge', from: '2026-12-15' });
// { expiryDate: '2026-12-20', days: 5, basis: 'category' }
```

## Functions

| Function | What it does | Used by |
|---|---|---|
| `daysUntilExpiry(date, {today})` | Whole days left: 0 is today, negative means expired | API, front-end |
| `getExpiryStatus(date, {today, soonDays})` | `expired`, `expiring_soon` (within 3 days by default) or `fresh` | API, front-end form preview |
| `describeExpiry(date, {today})` | "Expired yesterday", "Expires today", "Expires in 5 days"… | API, alert emails, front-end |
| `withExpiryInfo(item, opts)` | A copy of an item with all of the above added | Every API response |
| `sortByUrgency(items)` | Most overdue first, then by date and name; never changes the input | Item list, alerts |
| `summarise(items, opts)` | Counts by status, by location and by category, and the next item to expire | Dashboard |
| `itemsNeedingAttention(items, opts)` | Expired and expiring items, most urgent first | "Use these first", daily email |
| `groupByExpiryDay(items, {today, days})` | Items placed on a day-by-day timeline, plus overdue and later counts | "The next two weeks" on the dashboard |
| `suggestExpiryDate({category, location, from})` | A suggested date from published storage guidance when there's no printed date | "Suggest a date" button |
| `todayIn(timeZone)`, `addDays`, `isValidDate`, `toDayNumber` | Date helpers | API (today in Europe/Dublin), Joi validation |

## Design decisions

* **Dates are calendar days, not timestamps.** "Expires on 17 December" has no time of day, so the library converts dates to whole day numbers. This avoids time-zone and daylight-saving bugs, where midnight in Dublin is 23:00 the previous day in UTC.
* **"Today" is always explicit or time-zone aware.** Every function takes `{ today }`, so tests are repeatable and the server (in UTC) can use today's date in Ireland.
* **Pure functions.** Nothing reads a database or the clock unless you leave `today` out, so all of it is easy to unit test.
* **Shelf-life suggestions are sourced and deliberately cautious.** Each figure comes from published storage guidance (see [Sources for suggested dates](../../README.md#sources-for-suggested-dates)), using the cautious end of the range for the most perishable food in the category. With no location given, the shortest figure for the category is used.

## Tests

```bash
npm test -w packages/expiry-utils
```

54 Jest tests cover every function, including leap years, month and year boundaries, time zones, invalid input and default options. Line coverage is 100%.
