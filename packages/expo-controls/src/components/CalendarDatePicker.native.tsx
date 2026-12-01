import { Platform, Text, View } from 'react-native';
import DateTimePicker from '@expo/ui/community/datetime-picker';
import { allowedDay, dayKey, pickerDate, type CalendarDatePickerProps } from './CalendarDatePicker.types.ts';
export type { CalendarDatePickerProps } from './CalendarDatePicker.types.ts';

/** Native calendar selection only; appointment dragging stays in the scheduler. */
export function CalendarDatePicker({ value, onChange, label, min, max, disabled, testID, accentColor, colorScheme }: CalendarDatePickerProps) {
  const date = pickerDate(value);
  if (!date || disabled) return <Text accessibilityLabel={label} accessibilityState={{ disabled: true }}>{value}</Text>;
  return <View style={{ width: '100%', gap: 4 }}>
    <Text {...{className: 'text-text text-sm'}}>{label}</Text>
    <DateTimePicker value={date} mode="date" presentation="inline"
      display={Platform.OS === 'ios' ? 'inline' : 'default'}
      minimumDate={min ? pickerDate(min) : undefined} maximumDate={max ? pickerDate(max) : undefined}
      themeVariant={colorScheme} accentColor={accentColor} testID={testID}
      onValueChange={(_event, next) => {
        const day = dayKey(next);
        if (day !== value && allowedDay(day, min, max)) onChange(day);
      }} />
  </View>;
}
