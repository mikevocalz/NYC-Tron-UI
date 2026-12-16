// Civil date/time handling adapted from NYC-Tron #97 and Starter PR #94 (MIT).
// A civil value does not identify an instant or an appointment.
const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const monthDays = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

export function isCivilDay(value: string): boolean {
  const match = DAY.exec(value);
  if (!match) return false;
  const year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const limit = monthDays[month - 1];
  return year > 0 && limit !== undefined && day > 0 && day <= limit + (month === 2 && leap ? 1 : 0);
}

export function dateBounds(props: { minimumDate?: string; maximumDate?: string; min?: string; max?: string }) {
  const min = props.minimumDate ?? props.min;
  const max = props.maximumDate ?? props.max;
  if ((min !== undefined && !isCivilDay(min)) || (max !== undefined && !isCivilDay(max)) || (min && max && min > max)) {
    throw new RangeError("CalendarDatePicker requires valid chronological date bounds");
  }
  return { min, max };
}

export function allowedDay(value: string, min?: string, max?: string): boolean {
  return isCivilDay(value) && (min === undefined || value >= min) && (max === undefined || value <= max);
}

export const isCivilTime = (value: string): boolean => TIME.test(value);
const double = (n: number) => String(n).padStart(2, "0");
export const dayKey = (date: Date): string => [
  String(date.getFullYear()).padStart(4, "0"), double(date.getMonth() + 1), double(date.getDate()),
].join("-");
export const timeKey = (date: Date): string => double(date.getHours()) + ":" + double(date.getMinutes());

/** Adapt the day to the native engine without performing a UTC date conversion. */
export function pickerDate(value: string): Date | undefined {
  if (!isCivilDay(value)) return undefined;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(2000, 0, 15, 12);
  date.setFullYear(year!, month! - 1, day!);
  return dayKey(date) === value ? date : undefined;
}

/** The reference date never reaches the caller. */
export function pickerTime(value: string): Date | undefined {
  if (!isCivilTime(value)) return undefined;
  const [hour, minute] = value.split(":").map(Number);
  const date = new Date(2000, 0, 15, hour!, minute!);
  return timeKey(date) === value ? date : undefined;
}
