# Scheduling suite

Status: architecture and acceptance contract for the first-class NYC-Tron scheduling component family.

This document defines the shared UI and interaction layer. It does not authorize replacing an application's scheduler, booking workflow, data model, or business rules. The existing Moyo Learn drag-and-drop scheduler is the compatibility benchmark for the interactive scheduler.

## Product boundary

NYC-Tron owns reusable calendar presentation, time-grid geometry, event layout, gestures, keyboard alternatives, and accessible interaction contracts. The consuming application owns event data, persistence, booking, availability policy, permissions, billing, notifications, and domain-specific conflict decisions.

The scheduler must be useful as a controlled UI over application-owned data. It must not require a Tron backend, a Moyo dependency, or a particular event database.

## Existing components to preserve and compose

The repository already has useful calendar primitives:

- `CalendarMonthGrid` provides a controlled civil-date month grid, bounds, locale labels, week-start configuration, and keyboard date navigation.
- `YearGrid` provides year/decade selection.
- `DaySchedule` provides a read-only single-day agenda or resource timeline.
- `Timeline` provides a read-only chronological activity list.
- `DragGrabHandle` and the gesture transport/controller provide a controlled drag lifecycle for other reorder interactions.
- `AdaptiveColumns`, `ContentFrame`, `AdaptivePaneHost`, and the fold planner already establish the library's container-first and safe-pane layout rules.

The scheduling suite should compose or extend these capabilities where their contracts fit. Do not create competing month/year selectors or silently turn the read-only `DaySchedule` into a mutable booking engine. Interactive scheduling gets an explicit `Scheduler` contract.

## Component family

Expose general UI components through individual `@nyc-tron/ui` subpaths under `packages/ui/src/components/`. Keep pure calculations separate from React Native presentation.

| Component | Responsibility |
| --- | --- |
| `CalendarMonthGrid` | Existing month/date selection primitive; preserve its public contract. |
| `YearGrid` | Existing year and decade selection primitive. |
| `Calendar` | Coordinated month, week, day, and year navigation and event markers. |
| `Agenda` | Chronological event list with day grouping, paging, and caller-owned actions. |
| `Timeline` | Existing read-only activity timeline; do not conflate it with a time-grid scheduler. |
| `ScheduleTimeline` | Scrollable time grid with event placement, overlap lanes, and current-time marker. |
| `ResourceCalendar` | Resource columns for tutors, staff, rooms, equipment, or other app-defined resources. |
| `Scheduler` | Interactive composition for moving, resizing, creating, and selecting scheduled events. |
| `AvailabilityCalendar` | Display of app-computed available, blocked, and unavailable intervals. |
| `ScheduleToolbar` | Date navigation, view switching, filters, and responsive action slots. |
| `SchedulerProvider` | Shared locale, display time zone, labels, and optional controlled coordination; no hidden data ownership. |

The exact public export list is finalized after API review. Do not publish empty shells, fake platform adapters, or placeholder components to reserve names.

## Responsive behavior is a contract

Layout responds to the component's actual available container/pane width, not only the device model or global window width. A wide desktop window can contain a narrow inspector; a foldable can expose two independently sized panes. The scheduler must respond to the space it receives.

| Available space | Expected presentation |
| --- | --- |
| Narrow phone or narrow pane | Agenda/day-first presentation, compact date navigation, stacked controls, event details in a sheet or caller slot. Never force a full multi-resource grid into a tiny width. |
| Phone landscape / larger phone | Day timeline or compact week strip where it fits; preserve vertical scrolling and reachable actions. |
| Tablet / wide pane | Week timeline, optional resource columns, agenda/detail alongside the schedule when both minimum widths fit. |
| Foldable / dual-screen | Plan independently inside each hinge-safe pane. Never place a time grid, event target, or action across a hinge or reserved region. |
| Desktop / large window | Multi-resource day/week grid, filters and inspector when space allows; resource columns may scroll or virtualize horizontally. |

Responsive requirements:

- Use the current pane's measured constraints and existing adaptive layout/fold infrastructure. Do not invent a second device classifier or duplicate fold/hinge detection.
- Define minimum content widths for resource columns and let them scroll, collapse to a selected resource, or switch to agenda presentation when they do not fit.
- Keep toolbars wrapping, labels scaling, and action targets reachable at large text sizes and 200% web zoom.
- Do not use fixed-height event cards for arbitrary text. Allow titles, status, and action slots to wrap without clipping.
- Preserve mounted event children, focus, selected event, draft edits, and scroll intent while the container resizes or the view changes.
- Avoid rendering every resource and every time slot when the visible range is large; profile before choosing virtualization boundaries.
- Support RTL reading order while preserving the repository's physical-right rail and hinge-safe pane policy.
- Respect safe areas, keyboard geometry, and reserved regions supplied by the host.

## Scheduler interaction contract

Events are controlled records with stable IDs, resource IDs, civil/time-zone context, start and end instants, and caller-owned render data. The library may calculate visual placement; the app remains authoritative for persisted event values.

The drag lifecycle is preview-first and transactional:

1. Begin only after the configured activation threshold and pointer/touch policy are met.
2. Preview movement without mutating the caller's event collection.
3. Snap to the configured interval (5, 10, 15, or 30 minutes, or an explicit custom interval).
4. Report a proposed move or resize with the original event and proposed interval/resource.
5. Commit once when the host accepts the proposal.
6. Cancel on Escape, pointer cancellation, second-pointer takeover, unmount, lost capture, disabled state, or rejected host update. Restore the original visual position.

Required interactions:

- Move an event across time slots and resource columns.
- Resize its start or end with explicit accessible handles.
- Create an event by selecting/dragging across an empty interval when enabled by the host.
- Select/open an event without accidentally starting a drag.
- Support touch, stylus, mouse, trackpad, and keyboard operation.
- Provide keyboard alternatives to every drag-only operation (move earlier/later, change resource, extend/shorten, cancel).
- Keep a minimum 44 logical-point touch target for handles and controls.
- Announce selection, proposed changes, accepted changes, and cancellation through accessible status output.
- Handle overlapping events with deterministic lane placement and visible overflow treatment.
- Allow the host to disable move, resize, create, or resource changes independently per event and per user permission.
- Keep gesture preview separate from persistence. No network request is made by the component.

## Time and data correctness

- Distinguish a civil date from an instant. Do not parse date-only strings through the local JavaScript Date constructor.
- Require an explicit display time zone for instant-based schedules; document the behavior when an event belongs to a different resource time zone.
- Handle daylight-saving gaps and repeated local times without silently shifting or duplicating events.
- Use half-open intervals `[start, end)` for overlap and adjacency rules so one event ending at 10:00 does not collide with another starting at 10:00.
- Validate finite timestamps, positive duration, stable unique IDs, valid resource references, and supported date bounds.
- Model recurrence as a rule plus exceptions supplied by the host. The component displays occurrences; the host expands and persists recurrence.
- Treat conflict detection as a presentation hook/result, not a business decision. The app decides whether a proposed change is allowed.
- Keep formatting locale-aware and injectable for runtimes with incomplete ICU support.

## State, ownership, and styling

- Follow the repository rule: consuming apps own durable scheduling state in Zustand and pass controlled values/callbacks to components. Do not add React `useState` for application state.
- Use existing local-store/ref patterns only for transient interaction state that must not escape the component.
- Components receive theme tokens and slots from the app. Never hardcode a brand palette, fonts, radii, or glow.
- Preserve native platform defaults for focus, text scaling, reduced motion, disabled state, selection, and keyboard behavior unless the app explicitly overrides supported presentation.
- Do not introduce a new styling system, a calendar backend, a router, or a dependency on Moyo Learn.

## Moyo Learn compatibility

Moyo's current drag-and-drop scheduler remains in place while the shared API is built and verified. It is the reference workload for resource columns, tutor/session movement, resize behavior, permission-controlled editing, availability overlays, and conference-room scheduling.

The integration sequence is:

1. Inventory Moyo's current scheduler interactions, event shape, permissions, and regression tests.
2. Map each behavior to a Tron primitive or an explicit Moyo-owned adapter.
3. Add Tron primitives without changing Moyo's current production path.
4. Run Moyo's existing scheduler tests and interaction scenarios against the old implementation and the adapter.
5. Migrate one view at a time only after parity is demonstrated.
6. Keep Moyo-owned booking rules, session creation, conflict policy, authorization, persistence, and notifications in Moyo.
7. Do not delete or replace Moyo's scheduler until the owner explicitly approves a parity-backed migration.

## Platform and performance policy

- iOS and Android use React Native/native platform views and the existing gesture/native-adapter boundaries. No WebViews.
- Web gets an accessible pointer/keyboard implementation with the same scheduling model.
- Do not claim a custom CoreGraphics, Canvas, SwiftUI, or Compose renderer until it exists and has native build/runtime evidence. Choose specialized drawing only after profiling shows the standard native view composition cannot meet the target.
- Keep date math and event layout pure and independently testable.
- Avoid mounting a React element for every minute in a day. Render visible intervals and event blocks.
- Measure cold mount, view switching, scroll frame stability, drag preview latency, and memory with realistic resource/event counts before claiming performance.

## Acceptance gates

A scheduling-suite PR is not ready to merge until all applicable gates pass:

- API and package-export checks; no root barrel that imports unrelated heavy components.
- Unit tests for civil dates, locale week starts, time zones, DST boundaries, overlap lanes, half-open intervals, snapping, drag/resize proposals, cancellation, and invalid input.
- Component tests for empty/loading/error states, long labels, large text, RTL, keyboard controls, accessibility announcements, and event actions.
- Responsive tests at narrow phone, phone landscape, tablet, narrow split pane, dual-pane/foldable safe regions, and desktop widths.
- Interaction tests for touch, stylus/pointer, mouse, keyboard alternatives, drag cancellation, event resize, resource change, and host rejection.
- Moyo regression evidence showing no loss of tutor scheduling, student sessions, conference-room sessions, admin-only editing, or existing persistence behavior.
- iOS, Android, and web checks reported separately. Do not claim simulator/device/native acceptance from source tests alone.
- No React `useState` for app state, no WebViews, no stub adapters, no hidden backend assumptions, and no Moyo business logic copied into Tron.

## Delivery sequence

1. Pure date/time and interval model with focused tests.
2. Responsive read-only Calendar, Agenda, and ScheduleTimeline composition using existing primitives.
3. ResourceCalendar and deterministic overlap layout.
4. Scheduler gesture lifecycle, resize/create operations, keyboard alternatives, and permission callbacks.
5. Accessibility, virtualization, performance, and platform acceptance.
6. Moyo parity adapter and incremental migration after regression evidence.

This sequence keeps the existing Moyo scheduler working while Tron earns each reusable capability.

## Moyo Learn reference implementation

The current Moyo source is the compatibility reference, not a greenfield guess. Its existing `packages/app/features/schedule` implementation establishes:

- Day view is resource-major (one column per tutor/room); week view is date-major (seven civil-date columns for a focused resource).
- Events are absolute `Date` instants, positioned with an explicit IANA time zone via `Intl`; the model has tests for DST offset changes and midnight.
- Overlap uses half-open instant intervals and cluster-wide lane sizing.
- Moving snaps to 15-minute increments, preserves elapsed duration and clamps within the displayed day.
- Native drag uses Gesture Handler + Reanimated shared values on the UI thread, then commits once through `scheduleOnRN`. The existing web fork is keyboard-driven.
- The grid measures its own pane width, stretches columns when space is available, and preserves a 184pt minimum column width with horizontal scrolling when resources overflow.
- Moyo owns the Zustand schedule store, pending overrides, selection, booking sheet, role permissions, and app-specific conflict/persistence behavior.

The current Moyo screen explicitly labels its schedule as fixture/demo data; the UI interactions are present, but this is not evidence that production booking persistence is already connected. Tron must not claim otherwise.

## Current Tron implementation in PR #148

The new public import is:

```tsx
import { Scheduler } from "@nyc-tron/ui/components/data/Scheduler";
import type { SchedulerDay, SchedulerEvent } from "@nyc-tron/ui/components/data/Scheduler";
```

The implementation now includes:

- `scheduler-model.ts`: IANA-zone wall-clock extraction, civil date/week keys, day/week column planning, overlap lanes, elapsed-duration event geometry, current-time position, move/resize proposals, snapping, and measured-container column sizing.
- `Scheduler.tsx`: controlled day/week resource grid, sticky resource headers, current-time marker, availability overlays, empty-slot callbacks, resource movement (opt-in), event resizing, keyboard/accessibility actions, and container-measured columns that stretch or horizontally scroll.
- `SchedulerEventDrag.native.tsx`: UI-thread Gesture Handler/Reanimated drag, with one host callback on release.
- `SchedulerEventDrag.web.tsx`: pointer/touch drag plus keyboard alternatives.
- `scheduler-model.test.mjs`: model coverage for IANA/DST, overlap lanes, day/week columns, move/resize, grid geometry and responsive sizing.

The host owns Zustand state and passes controlled data/callbacks. Moyo can adapt its current store without giving Tron booking, authorization, persistence, or conflict policy.

## Responsive acceptance contract

| Container | Required behavior |
| --- | --- |
| Narrow phone/pane | Keep the time gutter readable; resource columns retain their minimum width and scroll horizontally. Do not squeeze all tutors into unreadable slivers. |
| Phone landscape / larger phone | Use the same measured-pane grid; expose more columns as they fit. |
| Tablet / wide pane | Stretch columns to consume available width while preserving readable event content. |
| Foldable / dual pane | Measure the actual pane. Keep the grid within hinge-safe bounds; each pane resolves independently. |
| Desktop | Stretch columns where possible; horizontally scroll only when the resource count exceeds the available width. |

The existing `CalendarMonthGrid`, `YearGrid`, and `DaySchedule` remain separate date-selection and agenda primitives. The scheduler is the interactive resource/time-grid component; it does not replace those components or Moyo's business workflow.

## Verification status

The source, tests, public subpath and declaration-surface entry are committed. GitHub Actions must still confirm the package build, API signature/inventory generation, source registry, browser interactions and platform builds. No device or screen-reader acceptance is claimed until those jobs finish and the corresponding reports are reviewed.

## Moyo adapter example

Moyo can adopt the shared grid without handing over its Zustand store or booking policy. Its existing resource `name` maps to Tron `label`; its event `Date` instants and IANA zone pass through unchanged.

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

This is an adapter shape, not a claim that Moyo has already migrated. Moyo's existing `ScheduleGrid` stays in its current route until a separate integration change proves parity for the existing tutor, student, room, permission and override flows. Keep `allowResourceMove={false}` for parity with today's Moyo drag behavior; enable it only after cross-resource authorization and conflict rules are explicitly tested. Do not pass `onEventResize` until Moyo defines and tests its resize policy.
