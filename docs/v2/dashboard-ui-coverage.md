# Dashboard UI coverage: Starter, Payload, and Medusa

This crosswalk compares reusable interfaces, not app routes. The Starter baseline
is [33ede201](https://github.com/mikevocalz/universal-spatial-starter/tree/33ede201).
It pins [Payload UI 4.0.0-beta.12](https://registry.npmjs.org/@payloadcms%2fui/4.0.0-beta.12)
and [Medusa UI 4.3.1](https://registry.npmjs.org/@medusajs%2fui/4.3.1), alongside
Medusa Dashboard 2.23.1. The Payload guides document existing components as
well as evolving interfaces; use the installed beta's public declarations
when a guide's example or name differs.

## Dashboard baseline

- Payload [consultations](https://github.com/mikevocalz/universal-spatial-starter/blob/33ede201/packages/payload/src/admin/ConsultationCalendar.tsx)
  and Medusa [delivery calendar](https://github.com/mikevocalz/universal-spatial-starter/blob/33ede201/apps/medusa/src/admin/routes/calendar/page.tsx)
  use the same Starter AdminSchedule. The NYC-Tron equivalent, DaySchedule,
  is a controlled agenda/timeline. It does not fetch bookings or pick a date.
- Payload [Overview](https://github.com/mikevocalz/universal-spatial-starter/blob/33ede201/packages/payload/src/admin/OverviewTables.tsx)
  and [Pages](https://github.com/mikevocalz/universal-spatial-starter/blob/33ede201/packages/payload/src/admin/SemanticCollectionList.tsx)
  use the Starter's table adapter. The Pages adapter keeps Payload's data,
  permissions and collection state and falls back to its stock list on
  specialized routes.
- The Medusa reconciliation report, Payload settings and product content widget
  use Medusa UI primitives. Reuse Tron Button, Card/Heading/Text, Banner,
  Badge/StatusDot and ToastProvider. Cover the loading placeholder with the
  Starter skeleton rather than a vendor-specific duplicate.

## Shared contracts to complete

| Priority | Reuse | Missing behavior or component |
| --- | --- | --- |
| 1 | DaySchedule, the existing Starter calendar controls | CalendarDatePicker and CalendarTimePicker are now in the v2 preview slice with civil values, labels, date bounds and disabled behavior. The separate CalendarDateRangePicker handles civil bounds and app-defined presets, and CalendarMonthGrid supplies the inline month grid. The caller owns clearing, timezone and appointment conversion. |
| 1 | The existing TanStack DataTable | The existing DataTable now accepts controlled server paging/sorting, search/filter slots, stable-ID selection and a bulk-actions slot. Pagination and FilterBar fill the paging and filter slots, and the `html` entry now exports semantic Table parts. Preserve backend permissions and app-owned requests. Priority columns/details, row links and native testing remain separate. |
| 1 | Starter LoadingSkeleton, Tron Badge/StatusDot | LoadingSkeleton is now in the v2 preview slice. Warning status mapping remains an existing Badge/StatusDot extension; no branded or animated placeholder dependency. |
| 2 | Field, FieldGroup, Select, OptionPicker and semantic primitives | SearchBar and TimezonePicker provide debounced search and IANA selection. Shared form bindings and, where needed, multi-select pill behavior remain separate. Keep the Payload and Medusa form providers in the dashboard adapters. |
| 2 | Dialog, Sheet, AlertDialog, menus, DropZone and FilePicker | SortableList, UploadManager and RelationshipPicker supply controlled reorder, transfer and relationship surfaces. Preserve caller-owned requests and IDs. Composable drawer/focus layouts remain separate. A generic file picker is not a queue, relation editor, or storage integration. |
| 2 | Starter Avatar, reusable status and form controls | Avatar, CurrencyInput and OTPInput are preview exports with browser coverage. Check real use before adding any vendor-only variations. |
| 3 | Tabs, Accordion/Collapsible behavior, toolbar and keyboard primitives where applicable | Step/progress navigation and bulk selection command affordances, without duplicating tabs or introducing a vendor command palette. |

The [Payload component catalog](https://payloadcms.com/docs/ui-components/overview)
also documents code editors, list controls, document actions, and uploads.
Document locks, drafts, publish/bulk permissions, relationship queries and
upload storage remain Payload responsibilities. Reuse native-editor or
Nitro Forge integration for editor capabilities where appropriate; a JSON
textarea, code editor, and rich-text editor are different contracts.

The [Medusa UI catalog](https://docs.medusajs.com/ui) exposes icons, layout,
forms, overlays and commerce controls. Its [table](https://docs.medusajs.com/ui/components/data-table)
and [date picker](https://docs.medusajs.com/ui/components/date-picker) are
behavior references, not dependencies for the kit. React Router route drawers,
product widgets, backend permissions and SDK calls remain app adapters.

Every new public entry needs an actual browser run through the package export;
native typecheck and an on-device interaction are separate evidence. This list
does not certify untested controls or authorize replacing host workflows.
