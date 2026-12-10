import { useId } from "react";
import { View } from "react-native";
import { Input } from "@nyc-tron/ui/components/html";
import { Label } from "@nyc-tron/ui/components/forms/Field";
import { allowedDay, dateBounds, isCivilTime } from "./calendar-model.ts";
import type { CalendarDatePickerProps, CalendarTimePickerProps } from "./CalendarDatePicker.types.ts";

export type { CalendarDatePickerProps, CalendarTimePickerProps } from "./CalendarDatePicker.types.ts";

const fieldClass = "w-full rounded-control border border-border bg-surface-raised px-3 text-sm text-text focus-visible:ring-2 focus-visible:ring-focus";

function CalendarInput(props: CalendarTimePickerProps & { type: "date" | "time"; min?: string; max?: string; accepts: (value: string) => boolean }) {
  const labelId = useId();
  const { type, min, max, accepts, value, label, onChange, disabled, testID, className } = props;
  return <View style={{ gap: 4 }} {...{ className }}>
    <Label nativeID={labelId}>{label}</Label>
    <Input type={type} value={value} min={min} max={max} editable={!disabled} testID={testID}
      accessibilityLabelledBy={labelId} className={fieldClass}
      onChangeText={next => { if (!disabled && next !== value && accepts(next)) onChange(next); }}/>
  </View>;
}

export function CalendarDatePicker(props: CalendarDatePickerProps) {
  const { min, max } = dateBounds(props);
  return <CalendarInput {...props} type="date" min={min} max={max} accepts={value => allowedDay(value, min, max)}/>;
}

export function CalendarTimePicker(props: CalendarTimePickerProps) {
  return <CalendarInput {...props} type="time" accepts={isCivilTime}/>;
}
