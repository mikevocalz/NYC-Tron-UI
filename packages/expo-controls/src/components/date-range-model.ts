import { allowedDay } from "./calendar-model.ts";

export interface CivilDateRange {
  start: string;
  /** Null until the user picks an end date. */
  end: string | null;
}
export type DateRangeValue = CivilDateRange | null;
export interface DateRangePreset {
  id: string;
  label: string;
  value: CivilDateRange & { end: string };
}
type Bounds = { min?: string | undefined; max?: string | undefined };

export function isDateRange(value: DateRangeValue, { min, max }: Bounds): boolean {
  return value === null || (allowedDay(value.start, min, max) &&
    (value.end === null || allowedDay(value.end, value.start, max)));
}

export function editDateRange(
  value: DateRangeValue, field: "start" | "end", day: string, bounds: Bounds,
): CivilDateRange | undefined {
  if (field === "end" && value === null) return undefined;
  const next = field === "start"
    ? { start: day, end: value?.end ?? null }
    : { start: value!.start, end: day };
  return isDateRange(next, bounds) ? next : undefined;
}

export const sameDateRange = (a: DateRangeValue, b: DateRangeValue): boolean =>
  a === b || (a !== null && b !== null && a.start === b.start && a.end === b.end);
