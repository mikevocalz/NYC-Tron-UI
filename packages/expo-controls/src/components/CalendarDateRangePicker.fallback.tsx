import { CalendarDatePicker } from "./CalendarDatePicker.fallback.tsx";
import { createCalendarDateRangePicker } from "./CalendarDateRangePicker.shared.tsx";

export type { CalendarDateRangePickerProps, CivilDateRange, DateRangePreset, DateRangeValue } from "./CalendarDateRangePicker.shared.tsx";
export const CalendarDateRangePicker = createCalendarDateRangePicker(CalendarDatePicker);
