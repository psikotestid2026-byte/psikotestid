/**
 * Calendar dates for birth dates and assessment dates.
 * A date-only value stays on that calendar day. A timestamp is read in Asia/Jakarta,
 * the same zone used by the participant report.
 */

export const REPORT_TIME_ZONE = 'Asia/Jakarta';

export interface CalendarDate {
  year: number;
  month: number;
  day: number;
}

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isRealCalendarDate(year: number, month: number, day: number): boolean {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false;
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31) return false;
  const probe = new Date(Date.UTC(year, month - 1, day));
  return probe.getUTCFullYear() === year && probe.getUTCMonth() === month - 1 && probe.getUTCDate() === day;
}

export function calendarDateInTimeZone(value: Date, timeZone: string = REPORT_TIME_ZONE): CalendarDate | null {
  if (Number.isNaN(value.getTime())) return null;
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(value);
  const read = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value);
  const year = read('year');
  const month = read('month');
  const day = read('day');
  if (!isRealCalendarDate(year, month, day)) return null;
  return { year, month, day };
}

/** Date-only strings keep their calendar day. Timestamps use Asia/Jakarta. */
export function parseCalendarDate(value: unknown, timeZone: string = REPORT_TIME_ZONE): CalendarDate | null {
  if (value instanceof Date) return calendarDateInTimeZone(value, timeZone);
  const text = String(value ?? '').trim();
  if (!text) return null;
  const dateOnly = text.match(DATE_ONLY);
  if (dateOnly) {
    const year = Number(dateOnly[1]);
    const month = Number(dateOnly[2]);
    const day = Number(dateOnly[3]);
    return isRealCalendarDate(year, month, day) ? { year, month, day } : null;
  }
  const parsed = new Date(text);
  if (Number.isNaN(parsed.getTime())) return null;
  return calendarDateInTimeZone(parsed, timeZone);
}

export function formatCalendarDateIso(date: CalendarDate): string {
  const month = String(date.month).padStart(2, '0');
  const day = String(date.day).padStart(2, '0');
  return `${date.year}-${month}-${day}`;
}

export function compareCalendarDate(left: CalendarDate, right: CalendarDate): number {
  if (left.year !== right.year) return left.year - right.year;
  if (left.month !== right.month) return left.month - right.month;
  return left.day - right.day;
}

/**
 * Completed years. The birthday counts on the assessment day.
 * A birthday later in the year, including 29 February before 1 March in a non-leap year, is not counted yet.
 */
export function ageInYears(birth: CalendarDate, on: CalendarDate): number {
  let age = on.year - birth.year;
  if (on.month < birth.month || (on.month === birth.month && on.day < birth.day)) age -= 1;
  return age;
}
