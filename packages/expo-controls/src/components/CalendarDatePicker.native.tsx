import { Platform, View } from "react-native";
import { Label } from "@nyc-tron/ui/components/forms/Field";
import { CalendarDatePicker as TextDate, CalendarTimePicker as TextTime } from "./CalendarDatePicker.fallback.tsx";
import { allowedDay, dateBounds, dayKey, isCivilTime, pickerDate, pickerTime, timeKey } from "./calendar-model.ts";
import type { CalendarDatePickerProps, CalendarTimePickerProps } from "./CalendarDatePicker.types.ts";

export type { CalendarDatePickerProps, CalendarTimePickerProps } from "./CalendarDatePicker.types.ts";

declare const require: (name: "@expo/ui/community/datetime-picker") => typeof import("@expo/ui/community/datetime-picker");
const supported = Platform.OS === "ios" || Platform.OS === "android";

export function CalendarDatePicker(props: CalendarDatePickerProps) {
  const { min, max } = dateBounds(props);
  const { label, className, value, onChange, disabled, testID, accentColor, colorScheme } = props;
  const date = pickerDate(value);
  const minimumDate = min ? pickerDate(min) : undefined;
  const maximumDate = max ? pickerDate(max) : undefined;
  // In 58.0.28 Android's inline control does not accept disabled.
  if (!supported || !date || disabled || !allowedDay(value, min, max) || (min && !minimumDate) || (max && !maximumDate)) {
    return <TextDate {...props}/>;
  }
  const Picker = require("@expo/ui/community/datetime-picker").default;
  return <View role="group" accessibilityLabel={label} style={{ gap: 4 }} {...{ className }}>
    <Label>{label}</Label>
    <Picker mode="date" value={date} presentation="inline" display={Platform.OS === "ios" ? "inline" : "default"}
      minimumDate={minimumDate} maximumDate={maximumDate} accentColor={accentColor} themeVariant={colorScheme} testID={testID}
      onValueChange={(_event, selected) => {
        const next = dayKey(selected);
        if (next !== value && allowedDay(next, min, max)) onChange(next);
      }}/>
  </View>;
}

export function CalendarTimePicker(props: CalendarTimePickerProps) {
  const { label, className, value, onChange, disabled, testID, accentColor, colorScheme } = props;
  const date = pickerTime(value);
  if (!supported || !date || disabled) return <TextTime {...props}/>;
  const Picker = require("@expo/ui/community/datetime-picker").default;
  return <View role="group" accessibilityLabel={label} style={{ gap: 4 }} {...{ className }}>
    <Label>{label}</Label>
    <Picker mode="time" value={date} presentation="inline" display={Platform.OS === "ios" ? "compact" : "default"}
      is24Hour accentColor={accentColor} themeVariant={colorScheme} testID={testID}
      onValueChange={(_event, selected) => {
        const next = timeKey(selected);
        if (next !== value && isCivilTime(next)) onChange(next);
      }}/>
  </View>;
}
