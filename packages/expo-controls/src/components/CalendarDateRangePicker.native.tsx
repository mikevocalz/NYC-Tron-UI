import { CalendarDatePicker } from "./CalendarDatePicker.native.tsx";
import { createCalendarDateRangePicker } from "./CalendarDateRangePicker.shared.tsx";

export type { CalendarDateRangePickerProps, CivilDateRange, DateRangePreset, DateRangeValue } from "./CalendarDateRangePicker.shared.tsx";
export const CalendarDateRangePicker = createCalendarDateRangePicker(CalendarDatePicker);
