// All date handling here is LOCAL. We never round-trip through
// `Date#toISOString()` for calendar keys, because that converts to UTC
// and can silently shift an entry to the wrong day near midnight.

const pad = (n) => String(n).padStart(2, "0");

/** Local YYYY-MM-DD for a given Date object. */
export function toISO(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Local YYYY-MM-DD for right now. */
export function todayISO() {
  return toISO(new Date());
}

/** Parse a YYYY-MM-DD string into a local midnight Date (never UTC). */
export function fromISO(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function isFuture(iso) {
  return iso > todayISO();
}

export const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export const WEEKDAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Monday of the week containing `date` (local). */
export function startOfWeek(date) {
  const d = new Date(date);
  const day = d.getDay(); // 0 = Sun ... 6 = Sat
  const diff = day === 0 ? -6 : 1 - day; // shift so week starts Monday
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

export function addWeeks(date, n) {
  return addDays(date, n * 7);
}

/** Array of 7 local YYYY-MM-DD strings, Monday -> Sunday, for the week containing `date`. */
export function weekDates(date) {
  const monday = startOfWeek(date);
  return Array.from({ length: 7 }, (_, i) => toISO(addDays(monday, i)));
}

export function formatWeekRange(date) {
  const dates = weekDates(date);
  const start = fromISO(dates[0]);
  const end = fromISO(dates[6]);
  const sameMonth = start.getMonth() === end.getMonth();
  const startLabel = start.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
  const endLabel = end.toLocaleDateString("en-IN", sameMonth ? { day: "numeric" } : { month: "short", day: "numeric" });
  return `${startLabel} – ${endLabel}`;
}

export function addMonths(year, month, n) {
  const d = new Date(year, month + n, 1);
  return { y: d.getFullYear(), m: d.getMonth() };
}

/** All local YYYY-MM-DD strings within a calendar month. */
export function monthDates(year, month) {
  const dim = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: dim }, (_, i) => `${year}-${pad(month + 1)}-${pad(i + 1)}`);
}

/** Split a month's dates into Monday-start weeks (may include days from an adjacent month at the edges, trimmed to this month). */
export function weeksInMonth(year, month) {
  const dates = monthDates(year, month);
  const weeks = [];
  let current = [];
  dates.forEach((iso) => {
    const dow = fromISO(iso).getDay(); // 0 Sun..6 Sat
    if (dow === 1 && current.length) {
      weeks.push(current);
      current = [];
    }
    current.push(iso);
  });
  if (current.length) weeks.push(current);
  return weeks;
}

export function formatMonthLabel(year, month) {
  return `${MONTH_NAMES[month]} ${year}`;
}

export function formatDayLabel(iso) {
  return fromISO(iso).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short" });
}

export function formatDayShort(iso) {
  return fromISO(iso).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}

export function formatTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
}

export function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}
