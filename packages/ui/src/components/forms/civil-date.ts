/*
 * Moved from forms/calendar-month-model (adapted from Universal Spatial
 * Starter packages/ui/calendar-date.ts, 33ede201399ac3d54e78a3f4e39d8cca9489dc69,
 * MIT; Copyright (c) 2026 Michael Allen; Copyright (c) 2025 Gursel Cakar) and the
 * Expo date picker model (adapted from NYC-Tron #97 and Starter PR #94, MIT).
 */
/**
 * Civil dates: `YYYY-MM-DD` strings in the proleptic Gregorian calendar,
 * years 1 to 9999. A civil date names a day on a wall calendar, not an
 * instant, so nothing here builds a `Date` in UTC or the device zone.
 * Shared by the calendar grid model and the @nyc-tron/expo-controls date
 * pickers, so both accept exactly the same days and bounds.
 */
const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

/** A civil date split into numbers; `month` and `day` start at 1. */
export interface CivilParts { year: number; month: number; day: number }

/** Inclusive civil-date limits. Either end may be absent. */
export interface CivilBounds { min?: string; max?: string }

/** Gregorian leap-year rule. */
export const isLeapYear = (year: number): boolean => year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);

/** Days in `month` (1 to 12) of `year`. */
export const daysInMonth = (year: number, month: number): number =>
  MONTH_DAYS[month - 1]! + (month === 2 && isLeapYear(year) ? 1 : 0);

/** Parts of a real civil date, or undefined for any other string. */
export function parseCivil(value: string): CivilParts | undefined {
  const match = DAY.exec(value);
  if (!match) return undefined;
  const year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return undefined;
  return { year, month, day };
}

/** True for a `YYYY-MM-DD` string that names a real day. */
export const isCivilDay = (value: string): boolean => parseCivil(value) !== undefined;

/**
 * Throws a RangeError with `message` unless every given bound is a civil date
 * and `min` is not after `max`.
 */
export function assertCivilBounds(
  { min, max }: CivilBounds, message = "Calendar bounds must be civil dates in chronological order",
): void {
  if ((min !== undefined && !isCivilDay(min)) || (max !== undefined && !isCivilDay(max)) ||
    (min !== undefined && max !== undefined && min > max)) {
    throw new RangeError(message);
  }
}

/** True when `value` is a civil date inside the inclusive bounds. */
export const withinCivilBounds = (value: string, { min, max }: CivilBounds): boolean =>
  isCivilDay(value) && (min === undefined || value >= min) && (max === undefined || value <= max);
