import type { ComponentType } from "react";
import { Platform, View } from "react-native";
import { Button } from "@nyc-tron/ui/components/Button";
import { Label } from "@nyc-tron/ui/components/forms/Field";
import type { CalendarDatePickerProps } from "./CalendarDatePicker.types.ts";
import { dateBounds } from "./calendar-model.ts";
import { editDateRange, isDateRange, sameDateRange, type DateRangePreset, type DateRangeValue } from "./date-range-model.ts";

export type { CivilDateRange, DateRangePreset, DateRangeValue } from "./date-range-model.ts";

export interface CalendarDateRangePickerProps {
  label: string;
  value: DateRangeValue;
  onChange: (value: DateRangeValue) => void;
  /** Inclusive civil dates (YYYY-MM-DD), not UTC instants. */
  minimumDate?: string;
  maximumDate?: string;
  /** The app computes these using its own timezone and calendar policy. */
  presets?: readonly DateRangePreset[];
  startLabel?: string;
  endLabel?: string;
  presetsLabel?: string;
  clearLabel?: string;
  disabled?: boolean;
  className?: string;
  testID?: string;
}

export function createCalendarDateRangePicker(CalendarDatePicker: ComponentType<CalendarDatePickerProps>) {
  return function CalendarDateRangePicker({
    label, value, onChange, minimumDate, maximumDate, presets = [], startLabel = "Start date",
    endLabel = "End date", presetsLabel = "Date range presets", clearLabel = "Clear date range",
    disabled = false, className, testID,
  }: CalendarDateRangePickerProps) {
    const bounds = dateBounds({
      ...(minimumDate === undefined ? {} : { minimumDate }),
      ...(maximumDate === undefined ? {} : { maximumDate }),
    });
    // Changing the app's bounds does not emit an implicit change. The picker
    // renders an empty draft if the app's previous value no longer fits.
    const current = isDateRange(value, bounds) ? value : null;
    const send = (next: DateRangeValue) => {
      if (!disabled && !sameDateRange(next, value)) onChange(next);
    };
    const edit = (field: "start" | "end", day: string) => {
      const next = editDateRange(current, field, day, bounds);
      if (next) send(next);
    };
    const ids = testID === undefined ? {} : { start: testID + "-start", end: testID + "-end" };
    const startMax = current?.end ?? maximumDate;
    const endMin = current?.start ?? minimumDate;

    return <View role="group" accessibilityLabel={label} testID={testID} style={{ gap: 8 }} {...{ className }}>
      <Label>{label}</Label>
      <CalendarDatePicker label={startLabel} value={current?.start ?? ""} disabled={disabled}
        {...(minimumDate === undefined ? {} : { minimumDate })}
        {...(startMax === undefined ? {} : { maximumDate: startMax })}
        {...(ids.start === undefined ? {} : { testID: ids.start })}
        onChange={day => edit("start", day)} />
      <CalendarDatePicker label={endLabel} value={current?.end ?? ""} disabled={disabled || current === null}
        {...(endMin === undefined ? {} : { minimumDate: endMin })}
        {...(maximumDate === undefined ? {} : { maximumDate })}
        {...(ids.end === undefined ? {} : { testID: ids.end })}
        onChange={day => edit("end", day)} />
      {presets.length > 0 ? <View role="group" accessibilityLabel={presetsLabel} style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {presets.map(preset => {
          const available = isDateRange(preset.value, bounds);
          const selected = sameDateRange(current, preset.value);
          return <Button key={preset.id} title={preset.label} variant={selected ? "primary" : "secondary"}
            disabled={disabled || !available}
            {...(Platform.OS === "web" ? { "aria-pressed": selected } : { accessibilityState: { selected } })}
            onPress={() => { if (available) send(preset.value); }} />;
        })}
      </View> : null}
      {value !== null ? <Button title={clearLabel} variant="ghost" disabled={disabled} onPress={() => send(null)} /> : null}
    </View>;
  };
}
