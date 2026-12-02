# Spatial Starter dashboard components

Checked Starter main `33ede201399ac3d54e78a3f4e39d8cca9489dc69` and the shared admin changes in [#94](https://github.com/mikevocalz/universal-spatial-starter/pull/94) and [#101](https://github.com/mikevocalz/universal-spatial-starter/pull/101).

| Existing dashboard use | NYC-Tron v2 disposition |
| --- | --- |
| Payload consultation calendar and Medusa delivery calendar use the same `AdminSchedule`. | `@nyc-tron/ui/components/data/DaySchedule` displays resource-time-zone labels, overlapping entries, loading/error/empty states and incomplete-data warnings. The agenda fits narrow panes; the read-only timeline is opt-in. The caller provides the date control, records, refresh handler, and optional agenda actions. |
| Payload health, Overview and the Pages list use the shared TanStack DataTable. Medusa reports use the same table kit. | Keep `@nyc-tron/ui/components/data/DataTable`. Server paging and lock-aware selection belong in an extension of that table's API and host adapters; this PR does not add or claim those features. |
| Payload document fields use shared TextField, Textarea and Select surfaces. | Reuse NYC-Tron's existing form controls and `Field`/`FieldGroup`; the CMS owns state, server validation and permissions. Existing Tooltip stays in `@nyc-tron/expo-controls`. |
| Starter's dashboard schedule and admin date range use `CalendarDatePicker`. | The CalendarDatePicker subpath in `@nyc-tron/expo-controls` exports controlled date and time pickers. Date range/presets stay separate, and DaySchedule still accepts caller-owned date controls. |
| FilterBar, Pagination and Checklist appear in the shared kit but were not imported by the examined Payload/Medusa dashboard routes. | Do not add duplicate dashboard controls on that evidence alone. |

This is a read-only component, not an appointment or delivery engine. It does not import Payload, Medusa, or the Starter; does not convert time zones; and does not create, reorder or reschedule bookings. Rendered browser cases are in `packages/ui/tests/browser/dashboard-schedule.spec.mjs`. Native device execution and a live admin migration are separate.
