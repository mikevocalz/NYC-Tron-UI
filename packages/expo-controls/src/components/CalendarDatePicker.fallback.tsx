import { useId, useState } from "react";
import { View } from "react-native";
import { TextField } from "@nyc-tron/ui/components/TextField";
import { allowedDay, dateBounds, isCivilTime } from "./calendar-model.ts";
import type { CalendarDatePickerProps, CalendarTimePickerProps } from "./CalendarDatePicker.types.ts";

export type { CalendarDatePickerProps, CalendarTimePickerProps } from "./CalendarDatePicker.types.ts";

/** A text draft accepts partial edits; the controlled value receives only valid civil values. */
function DraftField({ label, value, disabled, testID, className, formatHint, onChange, accepts }: CalendarTimePickerProps & { accepts: (value: string) => boolean }) {
  const id = useId();
  const [draft, setDraft] = useState(value);
  const [reported, setReported] = useState(false);
  return <View {...{ className }}>
    <TextField id={id} label={label} value={draft} editable={!disabled} testID={testID}
      helperText={formatHint} errorText={reported && !accepts(draft) ? formatHint : undefined}
      autoCapitalize="none" autoCorrect={false}
      onChangeText={next => { setDraft(next); setReported(false); }}
      onEndEditing={event => {
        const next = event.nativeEvent.text.trim();
        if (disabled) return;
        if (!accepts(next)) { setReported(true); return; }
        if (next !== value) onChange(next);
      }}/>
  </View>;
}

export function CalendarDatePicker(props: CalendarDatePickerProps) {
  const { min, max } = dateBounds(props);
  const range = min && max ? ` between ${min} and ${max}` : min ? ` on or after ${min}` : max ? ` on or before ${max}` : "";
  return <DraftField key={props.value} {...props} formatHint={props.formatHint ?? `Enter YYYY-MM-DD${range}.`}
    accepts={value => allowedDay(value, min, max)}/>;
}

export function CalendarTimePicker(props: CalendarTimePickerProps) {
  return <DraftField key={props.value} {...props} formatHint={props.formatHint ?? "Enter HH:mm in 24-hour time."} accepts={isCivilTime}/>;
}
