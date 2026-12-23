---
name: nyc-tron-scheduling
description: Build and review NYC-Tron calendar, agenda, timeline, resource calendar and drag-and-drop scheduler components. Use for Moyo Learn scheduler integration, responsive calendar layouts, event drag/resize, time grids, accessibility, foldables, and schedule correctness.
---

# NYC-Tron Scheduling Suite

## Required project context

Read `AGENTS.md`, `docs/v2/scheduling-suite.md`, `docs/EXACT_NATIVE_FEEL.md`, `docs/AGENT_WORKSTREAMS.md`, and the current implementations of `CalendarMonthGrid`, `YearGrid`, `DaySchedule`, `day-schedule-model`, `DragGrabHandle`, `drag-controller`, `drag-transport`, `AdaptiveColumns`, and `ContentFrame` before editing.

Read and apply these skills for the corresponding work:
- `skills/no-ai-slop/SKILL.md` for project docs and user-facing prose.
- `skills/mikevocalz-foldable-layouts/SKILL.md` for foldable, dual-pane and responsive geometry.
- `skills/callstack-react-native-best-practices/SKILL.md` for React Native rendering, scrolling, bundle and performance decisions.
- `skills/callstack-react-native-testing/SKILL.md` for component and interaction tests.
- `skills/callstack-create-react-native-library/SKILL.md` when changing package structure or public exports.

## Native gesture requirements

Native scheduler drag must use Gesture Handler 3 + Reanimated 4 + React Native Worklets, with the finger-following transform on the UI thread and a single host proposal on release. Keep these as optional peers for the scheduler subpath and retain a separate web implementation. Do not write Zustand or React state on every gesture frame.

## Ownership

Tron owns reusable UI, layout calculations and gesture mechanics. The host application owns event data, Zustand stores, persistence, authorization, booking, conflict policy, availability decisions and notifications. Never move Moyo business rules into Tron.

Moyo Learn's current drag-and-drop scheduler is the compatibility benchmark. Do not replace or delete it until the host integration demonstrates behavior parity for tutor sessions, student schedules, conference-room sessions, availability, admin-only editing, conflict handling and persistence.

## Responsive rules

- Base layout on the measured component/pane width, not device labels or window width alone.
- Use the existing fold/hinge normalization and pane ownership; never duplicate device detection.
- Narrow panes use agenda/day-first presentation. Wide panes may use week/timeline/resource columns. Resource columns scroll or collapse rather than shrink below readable widths.
- Preserve event selection, focus, drafts and scroll anchors through rotation, resize, fold/unfold and view changes.
- Keep interactive targets at least 44 logical points, respect text scaling, keyboard, safe areas, RTL and reduced motion.
- No WebViews. Do not claim a native SwiftUI/Compose/CoreGraphics renderer without a real adapter and device evidence.

## Moyo compatibility reference

Moyo's current scheduler is the ground-truth workload. Preserve its resource-major day view, date-major week view, `Date` instant event model, IANA time zone, DST-aware `Intl` calculations, half-open overlap lanes, duration-preserving 15-minute move policy, sticky resource header, measured-width/minimum-column behavior, and UI-thread native drag commit. The Moyo screen currently uses demo fixture data; do not claim production persistence from the UI implementation. Tron must not import Moyo's app store or business rules.

## Scheduling correctness

- Keep civil dates separate from instants. Do not parse date-only values with `new Date("YYYY-MM-DD")`.
- A date/time control does not create a timezone-aware instant. Require an explicit zone or a caller-supplied conversion policy.
- Preserve elapsed event duration across DST transitions. The scheduler resolver preserves the reference offset during repeated fall-back times and moves nonexistent spring-forward times to the next valid local time. Host booking forms must still define their own wall-time disambiguation policy.
- Use half-open intervals for collision and adjacency rules.
- Validate stable IDs, positive duration, resource references, minute ranges and snap intervals.
- Recurrence expansion, booking and conflicts remain host-owned; Tron may display supplied occurrences and proposed conflicts.
- Dragging is preview-only until one release. Cancellation, second pointer, host rejection, disabled state and unmount must restore the original visual state.

## State and API

- Use Zustand in host applications. Do not add React `useState`.
- Use the repository's `useLocalStore` for per-instance transient measurement and gesture previews only.
- Keep each public component importable from its own package subpath and update the package manifest, declaration snapshots, component inventory, docs and generated LLM registry together.
- Use semantic tokens and documented slots. No hardcoded palette, brand font, radius or glow.
- No stubs, fake native adapters, broad root barrels or hidden data/backend requirements.

## Verification

Run focused model tests, component interaction tests, TypeScript, package export/pack checks, browser responsive tests and relevant CI workflows. Report iOS, Android, web, foldable and desktop evidence separately. A source test is not a physical-device test. Profile realistic resource/event counts before adding virtualization or memoization.
