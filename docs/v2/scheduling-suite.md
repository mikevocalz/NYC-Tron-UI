# Scheduling suite

Status: preview implementation committed; package and platform acceptance remains gated on CI and device evidence.

This document defines the shared UI and interaction layer. It does not authorize replacing an application's scheduler, booking workflow, data model, or business rules. The existing Moyo Learn drag-and-drop scheduler is the compatibility benchmark for the interactive scheduler.

## Product boundary

NYC-Tron owns reusable calendar presentation, time-grid geometry, event layout, gestures, keyboard alternatives, and accessible interaction contracts. The consuming application owns event data, persistence, booking, availability policy, permissions, billing, notifications, and domain-specific conflict decisions.

The scheduler must be useful as a controlled UI over application-owned data. It must not require a Tron backend, a Moyo dependency, or a particular event database.

## Existing components to preserve and compose

The repository already has useful calendar primitives:

- `CalendarMonthGrid` provides a controlled civil-date month grid, bounds, locale labels, week-start configuration, and keyboard date navigation. `markedDates` takes per-day item counts from the host, draws a theme-coloured dot under each marked day and adds the count to the day's accessible name through `labels.events`. `onVisibleMonthChange` reports the first day of the shown month when the user moves the grid to another month, so the host can load that month's counts.
- `YearGrid` provides year/decade selection.
- `DaySchedule` provides a read-only single-day agenda or resource timeline.
- `Timeline` provides a read-only chronological activity list.
- `DragGrabHandle` and the gesture transport/controller provide a controlled drag lifecycle for other reorder interactions.
- `AdaptiveColumns`, `ContentFrame`, `AdaptivePaneHost`, and the fold planner already establish the library's container-first and safe-pane layout rules.

The scheduling suite should compose or extend these capabilities where their contracts fit. Do not create competing month/year selectors or silently turn the read-only `DaySchedule` into a mutable booking engine. Interactive scheduling gets an explicit `Scheduler` contract.

## Component family

The suite composes existing Tron primitives with one new interactive scheduler. It does not create duplicate calendar/date-picker/agenda implementations.

| Component | Status and responsibility |
| --- | --- |
| `CalendarMonthGrid` | Existing controlled month/date-selection primitive. |
| `YearGrid` | Existing year/decade selector. |
| `DaySchedule` | Existing read-only agenda/single-day list. |
| `Timeline` | Existing read-only chronological activity list. |
| `Scheduler` | New controlled day/week resource time-grid with move, resize, availability overlays and empty-slot callbacks. |
| `SchedulerEventDrag` | Internal platform fork: Reanimated/Gesture Handler on native; pointer/responder on web. |

Public import: `@nyc-tron/ui/components/data/Scheduler`. The scheduler does not need a provider because event data and durable state remain controlled by the host. It exports no backend, booking engine, recurrence database or hidden global store.

## Scheduler interaction contract

Events are controlled records with stable IDs, resource IDs, absolute `Date` start/end instants, and caller-owned render data. `SchedulerDay.timeZone` is the explicit IANA display zone. The app remains authoritative for persisted event values.

Implemented interactions:

- Day view: resource-major columns; week view: seven date columns for one focused resource.
- Drag to move vertically in time, snapping to the configured interval (15 minutes by default).
- Optional cross-resource drag in day view. It is off by default to preserve Moyo's current behavior.
- Drag resize handles for start and end, with a minimum duration equal to the configured snap interval.
- Keyboard/accessibility actions to move earlier/later, change resource when enabled, and extend/shorten an event.
- Tap/click an empty hour slot to request host-owned event creation; the callback receives civil date key, wall-clock minutes and IANA zone. The component does not persist or create bookings.
- Event selection, current-time marker, overlap lanes, host-supplied availability overlays and conflict/status labels.
- Native drag uses Gesture Handler + Reanimated shared values on the UI thread and commits one proposal on release. Web uses pointer/responder drag with keyboard alternatives.
- Cancellation or gesture interruption resets the visual translation and does not call the host's move/resize callback.

Ownership rules:

- The host controls `day`, `view`, selection, filters and callbacks. Moyo continues to own its Zustand schedule store.
- The host checks permissions and conflicts in `onEventMove` / `onEventResize`; Tron only reports proposals.
- The host expands recurrence rules and passes occurrences. Tron displays optional recurrence labels; it does not expand or persist recurrence.
- The host computes availability and conflict flags. Tron displays supplied overlays/flags; it does not decide whether a booking is allowed.
- The current implementation offers an empty-hour callback, not drag-to-create across an arbitrary interval.
- Cross-day drag in week view is not enabled; horizontal movement is reserved for resource changes in day view.

## Display, labels and theme

- `showViewSwitcher={false}` drops the Day/Week switch and its status line, for hosts with their own view tabs.
- `initialScrollMinute` sets where the hour grid opens. Without it the grid opens one hour above the current time when `showCurrentTime` is on and today is shown, else at the top.
- `formatHour(hour)` sets gutter labels and the hour in the empty-slot name; `formatTime(minuteOfDay)` sets every event time. Both default to 12-hour en-US text ("3PM", "9:30 AM"); pass formatters that return "15:00" and "09:30" for a 24-hour clock.
- `formatColumnLabel(column)` sets a header's text, such as "Mon" for "Mon 15" on a narrow screen; the full label stays the accessible name.
- `labels` covers every built-in string: `day`, `week`, `weekView`, `noResources`, `grid`, `now` and the move, resize and empty-slot names.
- Inside a `TronThemeProvider`, colours, radii, border widths and header and toolbar padding (from `density`) are set inline from the theme, which is what QNX and Marathon draw since they do not bundle Uniwind. Without a provider the className tokens read the app's theme CSS variables. The theme has no type scale, so text keeps the host's font.

## Time and data correctness

- Event `start` and `end` are absolute instants. The display date is a separate civil date; never parse date-only strings through `new Date("YYYY-MM-DD")`.
- Require one explicit IANA `timeZone` for the displayed schedule. The current component does not support mixed resource time zones in one grid.
- Use `Intl.DateTimeFormat.formatToParts` for wall-clock minutes and civil date keys; never apply a fixed UTC offset. On Hermes built without Intl (react-native-qnx on Marathon R1), the Scheduler reads `"UTC"` with UTC getters and treats every other zone, and the `"local"` sentinel, as the device zone.
- Event duration and overlap use elapsed instants, so DST transitions preserve actual duration. Move/resize resolution preserves the reference offset during repeated fall-back times and shifts nonexistent spring-forward times to the next valid local time. Repeated fall-back labels can still look identical; hosts should include zone abbreviations in custom event renderers where disambiguation matters.
- A slot callback returns `dateKey`, `startMinute`, `endMinute` and `timeZone`; the host converts this wall-clock selection into a booking instant and must define its disambiguation policy. Scheduler move/resize operations use the shared zone resolver.
- Use half-open intervals `[start, end)` for overlap and adjacency. An event ending at 10:00 does not collide with one starting at 10:00.
- Validate unique stable IDs, finite instants, positive duration, valid resource references and snap intervals.
- Move preserves elapsed duration. Resize preserves the opposite edge and enforces a minimum duration.
- Default labels use en-US formatting. Hosts should provide custom renderers/labels for localized display and resolve empty-slot wall times into booking instants using their own product policy.



## Moyo Learn compatibility reference

The current Moyo source is the compatibility reference, not a greenfield guess. Its existing `packages/app/features/schedule` implementation establishes:

- Day view is resource-major (one column per tutor/room); week view is date-major (seven civil-date columns for a focused resource).
- Events are absolute `Date` instants, positioned with an explicit IANA time zone via `Intl`.
- Overlap uses half-open instant intervals and cluster-wide lane sizing.
- Moving snaps to 15-minute increments, preserves elapsed duration and clamps within the displayed day.
- Native drag uses Gesture Handler + Reanimated shared values on the UI thread, then commits once through `scheduleOnRN`. The existing Moyo web fork is keyboard-driven.
- The grid measures its own pane width, stretches columns when space is available, and preserves a 184pt minimum column width with horizontal scrolling when resources overflow.
- Moyo owns the Zustand schedule store, pending overrides, selection, booking sheet, role permissions, and app-specific conflict/persistence behavior.

The current Moyo screen explicitly labels its schedule as fixture/demo data; the UI interactions are present, but this is not evidence that production booking persistence is already connected. Tron must not claim otherwise.

## Current Tron implementation in PR #148

Public import:

```tsx
import { Scheduler } from "@nyc-tron/ui/components/data/Scheduler";
import type { SchedulerDay, SchedulerEvent } from "@nyc-tron/ui/components/data/Scheduler";
```

The implementation includes:

- `scheduler-model.ts`: IANA-zone wall-clock extraction and resolution, civil date/week keys, day/week column planning, overlap lanes, elapsed-duration event geometry, current-time position, move/resize proposals, snapping and measured-container column sizing.
- `Scheduler.tsx`: controlled day/week resource grid, sticky headers, current-time marker, availability overlays, empty-hour callbacks, opt-in cross-resource movement, resize handles, keyboard/accessibility actions, and measured columns that stretch or horizontally scroll.
- `SchedulerEventDrag.native.tsx`: Gesture Handler + Reanimated UI-thread drag, committing one proposal on release.
- `SchedulerEventDrag.web.tsx`: pointer/touch drag with keyboard alternatives.
- `scheduler-model.test.mjs`: IANA/DST transitions, overlap lanes, day/week columns, move/resize, grid geometry, and responsive sizing.

The host owns Zustand state and passes controlled data/callbacks. Moyo can adapt its current store without giving Tron booking, authorization, persistence, or conflict policy.

## Moyo adapter example

Moyo can adopt the shared grid without handing over its Zustand store or booking policy. Its resource `name` maps to Tron `label`; event `Date` instants and the IANA zone pass through unchanged.

```tsx
const tronDay = {
  dayStart: moyoDay.dayStart,
  timeZone: moyoDay.timeZone,
  startHour: moyoDay.startHour,
  endHour: moyoDay.endHour,
  resources: moyoDay.resources.map(resource => ({
    id: resource.id,
    label: resource.name,
    avatarUrl: resource.avatarUrl,
    accent: resource.accent,
  })),
  events: moyoDay.events,
};

<Scheduler
  day={tronDay}
  now={now}
  view={scheduleView}
  focusedResourceId={focusedTutorId}
  selectedEventId={selectedEventId}
  editable={canManageSchedule}
  allowResourceMove={false}
  onViewChange={view => scheduleStore.getState().setView(view)}
  onEventSelect={event => selectEvent(event.id)}
  onEventMove={(current, proposal) =>
    setScheduleOverride(current.id, {
      start: proposal.start,
      end: proposal.end,
      resourceId: proposal.resourceId,
    })
  }
  onEmptySlotPress={slot => openMoyoBookingSheet(slot)}
/>
```

This is an adapter shape, not a claim that Moyo has already migrated. Moyo's existing `ScheduleGrid` stays in its current route until a separate integration change proves parity for tutor, student, room, permission and override flows. Keep `allowResourceMove={false}` for parity with today's Moyo drag behavior; enable it only after cross-resource authorization and conflict rules are explicitly tested. Do not pass `onEventResize` until Moyo defines and tests its resize policy.

## Acceptance gates

- API surface, declaration snapshot, library inventory and source-registry checks pass.
- Model tests cover civil dates, IANA zones, spring gaps, fall repeated times, half-open overlap, lane layout, move/resize bounds and responsive column sizing.
- Browser interaction tests cover mouse, touch/pen pointer, keyboard movement, event selection and cancellation.
- Native iOS and Android builds verify Gesture Handler/Reanimated/Worklets resolution and UI-thread drag behavior.
- Responsive tests cover phone, landscape, tablet, narrow split pane, foldable/dual-pane safe regions and desktop widths.
- Accessibility tests cover keyboard alternatives, custom actions, screen readers, text scaling, RTL and target geometry.
- Moyo regression evidence shows no loss of tutor scheduling, student sessions, conference-room sessions, admin-only editing or existing override/persistence behavior.
- Report iOS, Android and web results separately. Source tests do not prove device or screen-reader acceptance.
- No React `useState` for app state, no WebViews, no placeholder adapters, and no Moyo business logic copied into Tron.

## Verification status

The source, public package subpath, model tests, skills and agent profiles are committed. GitHub Actions must still confirm package build, generated API/library metadata, browser interactions and native platform builds. No device or screen-reader acceptance is claimed until those jobs finish and their reports are reviewed.
