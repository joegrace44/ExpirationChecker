// date helpers. expiry dates are calendar dates ("2026-12-15"), not moments in
// time, so everything here works in whole days. using day numbers instead of
// Date objects avoids time-zone and daylight-saving bugs (a Date at midnight in
// Dublin is 23:00 the day before in UTC)

const MS_PER_DAY = 86_400_000;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})/;

// convert "YYYY-MM-DD" (or a Date) into a whole number of days since 1970-01-01.
// @param {string|Date} value
// @returns {number}
export function toDayNumber(value) {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      throw new TypeError('Invalid date.');
    }
    return Math.floor(
      Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()) / MS_PER_DAY,
    );
  }
  if (typeof value === 'string') {
    const match = ISO_DATE.exec(value.trim());
    if (match) {
      const [year, month, day] = match.slice(1).map(Number);
      const ms = Date.UTC(year, month - 1, day);
      const check = new Date(ms);
      // reject dates such as 2026-02-30 that Date.UTC would quietly roll over
      if (check.getUTCFullYear() === year && check.getUTCMonth() === month - 1 && check.getUTCDate() === day) {
        return ms / MS_PER_DAY;
      }
    }
  }
  throw new TypeError(`"${value}" is not a valid date. Use the format YYYY-MM-DD.`);
}

// convert a day number back to "YYYY-MM-DD".
// @param {number} dayNumber
// @returns {string}
export function fromDayNumber(dayNumber) {
  return new Date(dayNumber * MS_PER_DAY).toISOString().slice(0, 10);
}

// true if value is a real calendar date in YYYY-MM-DD form (or a valid Date)
export function isValidDate(value) {
  try {
    toDayNumber(value);
    return true;
  } catch {
    return false;
  }
}

// add (or subtract) whole days: addDays("2026-12-30", 3) -> "2027-01-02"
export function addDays(date, days) {
  return fromDayNumber(toDayNumber(date) + days);
}

// today's date in a time zone, as "YYYY-MM-DD". the server runs in UTC, but
// "expires today" should mean today where the user lives.
// @param {string} [timeZone='UTC'] an IANA zone such as "Europe/Dublin"
// @param {Date} [now=new Date()]
export function todayIn(timeZone = 'UTC', now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const get = (type) => parts.find((part) => part.type === type).value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}
