import { useLayoutEffect, useRef, type ComponentRef } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { Button } from "@nyc-tron/ui/components/Button";
import { CalendarMonthGrid } from "@nyc-tron/ui/components/forms/CalendarMonthGrid";
import { Dialog } from "@nyc-tron/ui/components/overlays/Dialog";
import { Select } from "@nyc-tron/ui/components/Select";
import { useLocalStore } from "@nyc-tron/ui/components/useLocalStore";
import { CalendarDatePicker as DateField, CalendarTimePicker as TimeField } from "./CalendarDatePicker.fallback.tsx";
import { allowedDay, dateBounds, isCivilTime } from "./calendar-model.ts";
import type { CalendarDatePickerProps, CalendarTimePickerProps } from "./CalendarDatePicker.types.ts";

export type { CalendarDatePickerProps, CalendarTimePickerProps } from "./CalendarDatePicker.types.ts";

const choices = (count: number) => Array.from({length: count}, (_, n) => ({value: String(n).padStart(2, "0")}));
const hours = choices(24), minutes = choices(60);

// Like Kirigami Addons' DatePopup and TimePicker, keep edits local until
// confirmed. The keyboard field stays available for long jumps between years.
function Picker({mode, ...props}: CalendarDatePickerProps & {mode: "date" | "time"}) {
  const {value, label, disabled, testID, onChange} = props;
  const {min, max} = dateBounds(props);
  const isDate = mode === "date";
  const accepts = (next: string) => isDate ? allowedDay(next, min, max) : isCivilTime(next);
  const [draft, store] = useLocalStore<string | null>(() => null);
  const trigger = useRef<ComponentRef<typeof Pressable>>(null);
  const opened = draft !== null && !disabled;
  useLayoutEffect(() => {
    store.set(null);
  }, [value, min, max, disabled, store]);
  const close = () => {
    store.set(null);
    trigger.current?.focus?.();
  };
  const apply = () => {
    const next = store.get();
    if (disabled || next === null || !accepts(next)) return;
    close();
    if (next !== value) onChange(next);
  };
  const id = (suffix: string) => testID ? testID + "-" + suffix : undefined;
  const action = isDate ? "Choose date" : "Choose time";
  const Field = isDate ? DateField : TimeField;
  return <View style={{gap: 8}}>
    <Field {...props}/>
    <Button ref={trigger} testID={id("open")} title={action} variant="secondary" disabled={disabled}
      accessibilityLabel={action + ", " + label} accessibilityState={{expanded: opened}}
      onPress={() => { if (!disabled) store.set(accepts(value) ? value : isDate ? "" : "00:00"); }}/>
    {opened && <Dialog open title={label} testID={id("picker")} onOpenChange={open => { if (!open) close(); }}
      footer={<>
        <Button title="Cancel" variant="ghost" testID={id("cancel")} onPress={close}/>
        <Button title="Apply" testID={id("apply")} disabled={!accepts(draft)} onPress={apply}/>
      </>}>
      {isDate ? (
        <ScrollView horizontal contentContainerStyle={{flexGrow: 1}}>
          <View style={{minWidth: 336, flex: 1}}>
            <CalendarMonthGrid label={draft || action} value={draft} minimumDate={min} maximumDate={max}
              onValueChange={day => { if (accepts(day)) store.set(day); }}/>
          </View>
        </ScrollView>
      ) : (
        <View style={{flexDirection: "row", flexWrap: "wrap", gap: 12}}>
          <View style={{flexGrow: 1, flexBasis: 120}}>
            <Select label="Hour" testID={id("hour")} options={hours} value={draft.slice(0, 2)}
              onValueChange={hour => store.set(time => time === null ? null : hour + time.slice(2))}/>
          </View>
          <View style={{flexGrow: 1, flexBasis: 120}}>
            <Select label="Minute" testID={id("minute")} options={minutes} value={draft.slice(3)}
              onValueChange={minute => store.set(time => time === null ? null : time.slice(0, 3) + minute)}/>
          </View>
        </View>
      )}
    </Dialog>}
  </View>;
}

export function CalendarDatePicker(props: CalendarDatePickerProps) {
  return <Picker {...props} mode="date"/>;
}
export function CalendarTimePicker(props: CalendarTimePickerProps) {
  return <Picker {...props} mode="time"/>;
}
