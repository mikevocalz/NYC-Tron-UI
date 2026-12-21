// Civil date/time handling adapted from NYC-Tron #97 and Starter PR #94 (MIT).
// A civil value does not identify an instant or an appointment.
import { assertCivilBounds, isCivilDay, withinCivilBounds } from "@nyc-tron/ui/components/forms/civil-date";

const TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

export { isCivilDay };

export function dateBounds(props: { minimumDate?: string; maximumDate?: string; min?: string; max?: string }) {
  const min = props.minimumDate ?? props.min;
  const max = props.maximumDate ?? props.max;
  assertCivilBounds({ min, max }, "CalendarDatePicker requires valid chronological date bounds");
  return { min, max };
}

export function allowedDay(value: string, min?: string, max?: string): boolean {
  return withinCivilBounds(value, { min, max });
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
