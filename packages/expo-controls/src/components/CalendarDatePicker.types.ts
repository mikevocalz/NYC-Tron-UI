interface CalendarControlProps {
  value: string;
  onChange: (value: string) => void;
  label: string;
  disabled?: boolean;
  testID?: string;
  className?: string;
  /** Native host override; otherwise uses the platform tint. */
  accentColor?: string;
  colorScheme?: "light" | "dark";
  /** Entry instructions for the editable text fallback. */
  formatHint?: string;
}

/** Caller-owned Gregorian date, YYYY-MM-DD. Not an appointment instant. */
export interface CalendarDatePickerProps extends CalendarControlProps {
  minimumDate?: string;
  maximumDate?: string;
  /** Alias for minimumDate. */
  min?: string;
  /** Alias for maximumDate. */
  max?: string;
}

/** Caller-owned wall-clock time, HH:mm (24-hour value). */
export interface CalendarTimePickerProps extends CalendarControlProps {}
