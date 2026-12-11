// utils/dateUtils.js
// Helper functions for working with months.
// All dates are stored in UTC (a date "2026-12-05" is saved as 2026-12-05T00:00:00Z),
// so all month calculations here also use UTC.

const MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

// "2026-12" -> true / false
const isValidMonth = (value) => typeof value === 'string' && MONTH_REGEX.test(value);

// Current month as "YYYY-MM"
const currentMonth = () => new Date().toISOString().slice(0, 7);

// Use the month from the query string if valid, otherwise the current month
const monthOrCurrent = (value) => (isValidMonth(value) ? value : currentMonth());

// "2026-12" -> { start: 2026-12-01T00:00Z, end: 2027-01-01T00:00Z }  (end is exclusive)
const monthRange = (month) => {
  const [year, mon] = month.split('-').map(Number);
  const start = new Date(Date.UTC(year, mon - 1, 1));
  const end = new Date(Date.UTC(year, mon, 1));
  return { start, end };
};

// Move a month forward/backward: shiftMonth("2026-01", -1) -> "2025-12"
const shiftMonth = (month, offset) => {
  const [year, mon] = month.split('-').map(Number);
  const d = new Date(Date.UTC(year, mon - 1 + offset, 1));
  return d.toISOString().slice(0, 7);
};

// List of the last n months ending with `month` (oldest first)
const lastNMonths = (month, n) => {
  const list = [];
  for (let i = n - 1; i >= 0; i--) list.push(shiftMonth(month, -i));
  return list;
};

// Number of days in a month
const daysInMonth = (month) => {
  const [year, mon] = month.split('-').map(Number);
  return new Date(Date.UTC(year, mon, 0)).getUTCDate();
};

// Parse "YYYY-MM-DD" into a UTC Date. Returns null if invalid.
const parseDate = (value) => {
  if (typeof value !== 'string' || !DATE_REGEX.test(value)) return null;
  const d = new Date(`${value}T00:00:00.000Z`);
  // Reject impossible dates like 2026-02-31 (JS would roll them over)
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value) return null;
  return d;
};

module.exports = {
  isValidMonth,
  currentMonth,
  monthOrCurrent,
  monthRange,
  shiftMonth,
  lastNMonths,
  daysInMonth,
  parseDate,
};
