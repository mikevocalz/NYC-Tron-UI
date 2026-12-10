# Civil date and time controls

Import `CalendarDatePicker` and `CalendarTimePicker` from
`@nyc-tron/expo-controls/CalendarDatePicker`. Both use controlled string values.
Dates are Gregorian `YYYY-MM-DD`; times use 24-hour `HH:mm`. Only the date
picker accepts inclusive bounds. `minimumDate` and `maximumDate` take priority
over the original `min` and `max` aliases. Missing or invalid typed entries do
not replace the caller's value. Reset the value to an empty string from an
app-owned clear action. A date and a time do not select an appointment instant;
the app still owns the time zone and must handle gaps and repeated times.

Browser inputs go through the kit’s existing semantic `Input` boundary.
Expo UI 58.0.28 supplies SwiftUI and Compose pickers on iOS and Android; its web
entry returns nothing and is never used for the browser. Disabled fields,
empty values, and dates the device cannot represent as local dates use the kit's
labeled text field instead. QNX, Marathon, Windows and macOS can resolve the
editable text entry with their named package conditions. With standard React
Native resolution the adapter picks that fallback on non-iOS/Android hosts;
configure the named condition on hosts that do not ship Expo UI, so their
bundler never resolves its optional peer.

Source: [NYC-Tron #97](https://github.com/mikevocalz/NYC-Tron-UI/pull/97),
[Starter #94](https://github.com/mikevocalz/universal-spatial-starter/pull/94)
and the installed Expo 58.0.28 implementation. Scoped checks cover app
callbacks in Chromium, typed fallback behavior, 5 time zones, civil bounds,
and the compiled native adapter contract. There is no native device acceptance,
date-range preset UI, or booking mutation in this change.
