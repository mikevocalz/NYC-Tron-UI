/** A civil calendar date (YYYY-MM-DD), not an appointment instant. */
export interface CalendarDatePickerProps {
  value: string;
  onChange: (day: string) => void;
  label: string;
  min?: string;
  max?: string;
  disabled?: boolean;
  testID?: string;
  accentColor?: string;
  colorScheme?: 'light' | 'dark';
}
/** Use local noon for date-only UI; the scheduler resolves its own IANA zone. */
export function pickerDate(day: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return undefined;
  const [y, m, d] = day.split('-').map(Number);
  const date = new Date(0);
  date.setFullYear(y!, m! - 1, d!);
  date.setHours(12, 0, 0, 0);
  return dayKey(date) === day ? date : undefined;
}
export function dayKey(date: Date): string {
  return [String(date.getFullYear()).padStart(4, '0'), String(date.getMonth()+1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}
export function allowedDay(day: string, min?: string, max?: string): boolean {
  return !!pickerDate(day) && (!min || day >= min) && (!max || day <= max);
}
