# Universal Spatial Starter → NYC-Tron v2 component coverage

**Compared:** Universal Spatial Starter [main `33ede201`](https://github.com/mikevocalz/universal-spatial-starter/tree/33ede201399ac3d54e78a3f4e39d8cca9489dc69) (remote HEAD verified) and NYC-Tron [#99 `a9213ef`](https://github.com/mikevocalz/NYC-Tron-UI/tree/a9213eff82fe21f4094b5f97dda76dfabbb50de1). Starter publishes 52 `@acme/ui` entry points including root, tooling, host adapters and vendor facades. NYC-Tron #99 has 142 `@nyc-tron/ui` entry points; the generated catalog across 16 packages has 170 component export rows / 149 declaration identities (aliases make these counts different). These are surface counts, not behavioral parity or completion percentages. Other open v2 workstreams [#98](https://github.com/mikevocalz/NYC-Tron-UI/pull/98), [#100](https://github.com/mikevocalz/NYC-Tron-UI/pull/100), [#101](https://github.com/mikevocalz/NYC-Tron-UI/pull/101), [#102](https://github.com/mikevocalz/NYC-Tron-UI/pull/102), [#103](https://github.com/mikevocalz/NYC-Tron-UI/pull/103), [#104](https://github.com/mikevocalz/NYC-Tron-UI/pull/104) do not add an implementation of any general UI gap listed below at their audited heads.

**Status key:** **Present** means a verified export and applicable behavior, not a drop-in TypeScript signature or platform acceptance. **Extend** means an existing owner lacks a named behavior. **Add** means no reusable owner for the contract was found. **Host only** means preserve the adapter/escape hatch at the consumer or platform layer, not another general UI component. **Scope** means a public Starter family requiring an explicit ownership decision, not an accidental omission.

## Changes after this audit snapshot

The immediate successor, [`adfe2f8`](https://github.com/mikevocalz/NYC-Tron-UI/commit/adfe2f86692007f589b96401ff4e1376dc420b58), added the public Divider, LoadingSkeleton, CalendarDatePicker and CalendarTimePicker. Its date/time work does not supply the Starter's full inline month grid.

This integration adds the following preview subpaths on top of that successor. The tables below retain the audit findings at `a9213ef`; these additions supersede those specific gaps, not the rest of the table.

| Public entry | Contract and boundaries |
| --- | --- |
| `@nyc-tron/ui/components/content/Avatar` | Image with initials/error fallback and optional decorative semantics. No Starter palettes. |
| `@nyc-tron/ui/components/forms/CurrencyInput` and `OTPInput` | Exact decimal minor units supplied by caller codec; no exchange rate, charge, OTP generation or authentication. |
| `@nyc-tron/ui/components/forms/SearchBar` and `TimezonePicker` | Controlled editing and cancelable search delivery; locale-aware filtering preserves original IANA IDs. |
| `@nyc-tron/ui/components/data/RelationshipPicker` and `SortableList` | Controlled selection and accessible move buttons. No relationship authorization/queries, drag UI or vendor ownership. |
| `@nyc-tron/ui/components/files/UploadManager` | Renders caller-owned transfers; retry/cancel/remove are caller callbacks. No upload or storage authority. |
| `@nyc-tron/expo-controls/CalendarDateRangePicker` | Ordered civil dates, caller-owned presets, cleared/incomplete state, and platform dispatch through the existing date picker. No appointment timezone conversion. |

The next DataTable change keeps the same public TanStack component. It adds controlled server page/sort state with authoritative row count, app-owned search/filter slots, stable-ID selection across pages, and an app-owned bulk-action slot. It does not ship native HTML table semantics, inline client pagination, Starter's responsive priority/detail and row-link behavior, server queries, or a CMS migration. This integration does not rewire Starter dashboards or certify native hardware behavior.

The 2026-12-03 component pass adds these preview subpaths. Each one composes an existing Tron owner; none adds a styling stack or a Starter preset.

| Public entry | Contract and boundaries |
| --- | --- |
| `@nyc-tron/ui/components/forms/CalendarMonthGrid` | Inline month of civil `YYYY-MM-DD` dates with inclusive bounds, a locale and a week start. One tab stop; arrows, Home/End and PageUp/PageDown (Shift for a year) follow the WAI-ARIA date grid, mirrored in RTL. Date math never passes through a time zone. |
| `@nyc-tron/ui/components/data/Pagination` | Previous/Next and the visible row range for app-owned paging, with an optional page-size Select. The app chooses the compact layout. It never fetches or slices rows. |
| `@nyc-tron/ui/components/data/FilterBar` | FilterBar and FilterChip: applied filters as a named, wrapping list with per-chip remove buttons, plus optional Add filter and Clear all. Filter state stays with the app. |
| `@nyc-tron/ui/components/LinkButton` | Button's variants and sizes on a real `<a href>` on web; on native, a pressable with role link that follows the semantic Link's href rules. |
| `@nyc-tron/ui/components/layout/Collapsible` | Controlled disclosure with `aria-expanded` and `aria-controls`. Closed content stays mounted, so form state inside survives. |
| `@nyc-tron/ui/components/content/Timestamp` and `MaskedValue` | Absolute or relative time against an app-supplied clock, with the absolute time in the accessible name; a server mask that the app replaces with the revealed value after its own confirmation. |
| `@nyc-tron/ui/components/html` (extended) | Table, TableCaption, TableHead, TableBody, TableRow, TableHeaderCell and TableCell: real table elements on web, RN table roles on native. |

Still open from the tables below: shared typed form bindings (`useAppForm`), Image/Photo, CopyButton (needs a clipboard owner on native), NotificationPreview, YearGrid and the decorative and media families marked Scope.

## Controls, content and feedback

| Starter API | Disposition at #99 | Why / target owner |
| --- | --- | --- |
| Button, Card, IconButton, Badge, Banner, EmptyState, ErrorMessage, StatusDot, KeyValueList | Present | Same general owner. Retain Tron token recipes, not Atelier/neon variants. `EmptyState.art`/action and exact Card slot variants should be checked when migrating callsites, not counted as new components. |
| Text, Heading | Present / extend | Semantic `components/html` exports both; preserve real heading hierarchy. Compare cross-platform typography, text effects and truncation separately; app fonts/presets are not required. |
| LinkButton | Extend | Tron has Button and semantic Link separately. LinkButton promises a real browser anchor with ordinary link behavior plus button styling. Compose with existing Link/Button tokens; do not substitute a Pressable or copy Solito route ownership. |
| TextField, Textarea, Select, OptionPicker, Checkbox, Switch, FormField, FieldGroup/FieldSection | Present / extend | Existing TextField, Textarea, Select, OptionPicker, Checkbox, Switch, Field and FieldGroup. Compare paste callback contract, slots/error linkage, native selection and thumbnail-rich options before migrating. OptionPicker is new in #99. |
| PlainSelect, SemanticSelect | Extend / host only | Select and `@nyc-tron/expo-controls/NativeDropdown` exist. PlainSelect is low-level conditional selection; real `select/option` DOM/form submission belongs to semantic web owner; don't duplicate NativeDropdown or claim RN choices are select elements. |
| SearchBar | Add or compose canonically | Input is not complete: verify labeled search, clear affordance and onSubmit semantics; preserve app query/filter ownership. CatalogSection consumes it. |
| Pagination, FilterBar, FilterChip | Add or compose canonically | No corresponding public pager/filter composites; generic Button/Badge don't establish page boundaries, accessible current page or selected/removable filter semantics. Coordinate pager with DataTable. |
| Checklist, CheckRow; StatusRow; Timestamp; MaskedValue; CopyButton | Partly shipped in v2 | Checklist and CheckRow expose named results without treating a check as an editable checkbox. Timestamp and MaskedValue are available. StatusRow composition and native clipboard behavior remain open. |
| NotificationPreview; YearGrid | Add / assess reuse | Public root exports, not replacement of Toast or Calendar. Notification preview is a display component; year-grid has app-steered step navigation. No non-test production callsite confirmed during focused search. |
| AuthProviderButton, AppleMark, GoogleMark | Host only / scope | Provider calls and requirements belong to auth host. Consider only generic provider-brand button conventions or mark assets; no auth routing or credentials in Tron. Scan license/brand requirements before copying. |
| LoadingSkeleton | Add; separate candidate prepared | No public Skeleton at `a9213ef`; support busy-region semantics and reduced motion, not a spinner substitution. Commerce `parts.tsx` and ShowroomScreen use it. |
| ProgressBar | Present | Tron feedback ProgressBar owner. Different decorative neon styles are not parity blockers. |
| RainLoader, ArrowLoader, CircularProgress, TurbineLoader | Scope / extend | Spinner/ProgressBar cover the ordinary loading/progress contracts. Circular determinate progress is not the same as Spinner; decorative branded shapes need independent value and motion review. |
| Toast, ToastCard, notify, Toaster | Present / extend | Tron Toast, ToastProvider, ToastViewport plus announce model. Verify queue/lifetime/deduplication/action behavior and native/browser announcement before labeling Starter host semantics interchangeable; no Sonner/auth app dependency. |
| DropZone | Present / extend | Tron DropZone and FilePicker cover generic input. Compare accept, disabled, multiple, rejection and keyboard fallbacks; DropZone is not the full upload manager. |
| Avatar | Add | No equivalent component exposure found. Preserve image, initials/fallback and decorative naming; leave Starter gradient presets out. |
| Image, Photo | Add / extend | Lightbox uses RN Image internally; it does not expose the reusable Image/Photo wrappers. A portable image owner should cover alt/decorative semantics, intrinsic ratio, fit, dark-source art and error/fallback where applicable. Tailwind props/optional Next optimization stay host-side; do not require Solito. |
| EditorialCard | Scope / compose | Existing Card is the owner, but no one-to-one editorial composition; port reusable slot contract only if needed, not material/story/brand layout. |

## Layout, overlays, navigation and schedules

| Starter API | Disposition at #99 | Why / target owner |
| --- | --- | --- |
| Container | Present / extend | ContentFrame covers constrained readable content; compare container alignment, gutters and props before migrating. |
| Divider | Add; exact separate candidate | Missing from `a9213ef`. Local candidate `924476f9` implements canonical decorative Divider; keep semantic `separator` as a separate opt-in/check, not labels or motifs by default. |
| SceneFrame | Present | Newly exported; renderer slot and theme-neutral frame. Does not mean Three/WebGPU/Viro ports. |
| BentoGrid / rules | Add or compose | AdaptiveColumns provides ordinary wrapping, not span rules/mosaic, deterministic layout constraints, tile API or authored-motion contract. Keep the generic span solver/slots separate from the Kinetrell web effects and Starter presets. |
| SafeArea / reserved regions, AdaptivePanes, SplitView, pane parts, window/size classes, adaptive navigation placement | Present / extend | `@nyc-tron/panes` provides AdaptivePaneHost and SafeAreaFoldableLayout, `reserved-regions` + core nav planners own fold policy. AppKit SplitView is macOS-only; map shared Starter SplitView/parts to adaptive panes/handles by behavior, not by name. Preserve mounted state, physical rails and fold rules. |
| TabBar, Toolbar, TabBarAccessory | Present / extend | First two have Tron's existing owners; accessory has no direct public equivalent. Use Action/Toolbar slots if scope is generic; keyboard/system placement remains native host-owned. |
| KeyboardAwareScroll | Extend / scope | Existing scrollable overlay bodies and safe areas don't promise input focus avoidance, keyboard insets and restoration in general forms. Integrate at host with keyboard capability, no raw DOM in consumer. |
| Modal, Dialog, DialogCard, ResponsiveDialog, ConfirmDestructive, BottomSheet, SheetSurface | Present / extend | Dialog, Sheet and AlertDialog are correct owners. Modal/Card/SheetSurface need only separate exposure if consumer needs generic composition. ResponsiveDialog intentionally switches presentations. Check confirm busy/dismiss/focus/choices and responsive behavior rather than count names. |
| Lightbox | Present | #99 uses controlled Dialog, gallery image/position/keyboard entry tests. No proof of physical-device behavior. |
| Tooltip | Present in platform packages | `@nyc-tron/expo-controls/Tooltip`, AppKit tooltip, WindowsTooltip; compare web Escape/aria-describedby/touch accessibility by host. No need to clone the artifact under general UI if existing import contract works. |
| Collapsible, Menu, NativeSlot, Slider | Present / extend / host only | CollapsibleDrawer/HTML details are not generic disclosure; add shared Collapsible only for a generic child panel contract. NativeActionMenu/ContextMenu cover actions but validate trigger, disabled item, dismissal and keyboard interaction. NativeSlot is a platform integration escape hatch. NativeSliderField/SliderField own range input; compare labels/discrete steps/track/drag before claiming API parity. |
| CalendarDatePicker, CalendarTimePicker, CalendarMonthGrid, `calendar-date` helpers | Add | No component exposure in exact #99 or audited other v2 drafts. Starter consultation booking uses real date and time independently (`packages/app/screens/inbox/ConsultationsScreen.tsx`, controls at lines 195/198). Port a day-key/local-date contract, min/max/step/disabled validation, keyboard month/day behavior, native pickers and deterministic fallback; do not convert local dates to UTC casually. |
| `admin/schedule` AdminSchedule | Present core / extend composition | #99 ships DaySchedule with controlled day, resources/overlap, live/error/truncated/empty states and compact/browser timeline. Final shared date-picker integration remains distinct. Real callers are Medusa delivery route `apps/medusa/src/admin/routes/calendar/page.tsx` and Payload `packages/payload/src/admin/ConsultationCalendar.tsx`; those own data authorization/fetching and adapters. |
| Timeline | Shipped in v2 | General activity history preserves caller order and uses the shared Timestamp and List. Editor/media timelines remain in Nitro Forge. |

## Data, forms and web semantic hosts

| Starter API | Disposition at #99 | Why / target owner |
| --- | --- | --- |
| DataTable, `admin/table` | Extend existing DataTable | Starter `data-table-core.tsx` has client pagination, controlled server sort/paging with authoritative page/total (no double sort/slice), bulk selection, href/current record, priority columns, grouped record/details display, captions and error/loading/empty states. Tron today has local TanStack sort, fixed layout/proportions and virtualized card/table; not full parity. Semantic web table needs real table/header/caption/body semantics and current sort. |
| Payload SemanticCollectionList, HealthTable, OverviewTables | Host only | All consume Starter admin/table. SemanticCollectionList preserves Payload auth, cached query, sort heading, selection cells, grouping/drawer fallback, locks and pagination; it passes current page once and `sortable=false`. Port compatible render contract, not Payload queries/roles/vendor components. |
| VirtualList | Shipped in v2 | Named, bounded vertical list using RN FlatList and RN Web with app-owned items and keys. The packed browser fixture tests windowing, empty state, row positions, and keyboard scrolling. Native screen-reader behavior remains unverified. |
| `form`: useAppForm, withForm, useFieldContext, useFormContext, useFormStore | Add over existing fields | Starter's TanStack createFormHook plus typed control bindings are not in #99. Do not duplicate Zustand component state or copy a consumer's schema. Public form owner needs submit/pending, controlled values/validation/blur and accessibility. |
| `admin/form`, `admin/form-controls` (TextField, Textarea, Select, Checkbox, Switch, Button) | Host only / extend semantics | DOM wrappers are separate from shared control behavior. Payload actively uses Select/TextField/Textarea via `Semantic*Field.tsx`; keep Payload validation and auth in Payload, align real labels/required/describedby and exact DOM form behavior in a general web layer. |
| `admin/content`: DateRangePicker, TimezonePicker, SortableList, UploadManager, JsonEditor, DiffViewer | Extend / scope | DateRange/Timezone can build on separate portable date controls and select. SortableList can reuse drag owner but needs ordered keyboard alternative, same semantics and screen-reader announcements. UploadManager extends DropZone/FilePicker with rows/retry/progress/cancel/remove, not upload authority. JSON/Diff can be developer/admin adapters over an appropriate editor; no editor engines in Tron. No production callsite found in scoped app/Payload/Medusa grep for these six named APIs. |
| `html` and `primitives`: common Page, Main, Header, Footer, Nav, Section, Article, Aside, Heading, Paragraph, Text, Link, Input | Present | `@nyc-tron/ui/components/html` exports these web/native hosts; retain actually semantic markup on web. |
| Figure, Figcaption, Address, Details, Summary, Time, OrderedList, DescriptionList/Term/Details, Search, Output, VisuallyHidden; HTML Button/Form/Fieldset/Legend/Label/Textarea/Select/Option; Table/TableHeader/TableBody/TableRow/TableCell/TableHeaderCell/TableCaption | Extend semantic web owner | These are genuine Starter wrappers not exported in that exact Tron semantic entry. Existing RN styled List, Button and Textarea do not silently count as DOM form/table/link semantics. Label elsewhere in Field is not a general form host. Do not implement raw HTML per app; keep it inside the semantic library. |
| `html/host`, `html/elements` View/NativeDialog/Progress/Meter/Video/Audio/Canvas/Svg/SvgPath/Script and heading variants | Host only / extend relevant semantics | Low-level host elements include explicit media/rendering/bootstrap adapters; no claim that each raw DOM surface is itself a reusable native product control. Example Starter route theme bootstrap uses kit Script; keep document boot order in web host. |
| `tw`, `control-look`, `use-instance-store`, `haptics`, `icons`, `native` | Host only / existing owners | Styling/external store/haptics/icons already have Tron or platform owners; native is Expo SDK 58 universal/community escape hatch (Host, Picker, etc.), not a second public catalog to copy wholesale. Keep per-platform alternatives and license/provenance. |

## Media, charts, motion and optional visual families

| Starter API | Disposition at #99 | Why / target owner |
| --- | --- | --- |
| StatCard | Present | New export composes Card and app-owned sparkline slot. Not a built-in chart engine; verify caller supplies accessible chart description. |
| NeonLineChart, NeonSparkline, NeonBarChart, NeonDonutChart | Extend chart owner / scope | `@nyc-tron/native-charts/NativeChart` is the appropriate owner; map line/bar/donut/sparkline individually including responsive sizing, accessible summary, data gaps and web fallback; do not install default neon assets or invent 1:1 API. |
| VoiceRecorder, AudioPlayer, Waveform | Scope / extend appropriate owner | Platform-services media/playback exist, not evidence for UI/record permissions/seek/waveform; reusable recorder/player controls need testable consent/playback contracts. Editor waveform or media timeline belongs in Forge (D10), not imported as a general UI dependency. |
| FadeIn, ScaleIn, SlideUp, PressScale, `motion-recipes`, `motion-recipes/web`; LazyScene, SceneSection, useInView/useReducedMotion | Scope / extend | Theme/motion preference support and SceneFrame are not exact entry points. Port pure reduced-motion-aware recipes/hooks only with genuine reusable consumer; Kinetrell/Lenis/GSAP and app staging stay optional, not unconditional UI imports. |
| ThreeCanvas, HolographicTerrain, GpuCanvas, FloorPlanCanvas, skia-wasm facades | Host only / scope | Rendering and GPU/plugin support remain separate cross-platform renderer workstreams; do not infer readiness from frame, WebXR docs or PICO packaging probes. Domain floor plan and demo terrain not generic decorations. |
| AccentFrame, CornerCutFrame, SolidPanel, NeonChevron, NotchFrame, BeamFrame, CardSlider, CardSliderImageItem, CircuitButton, GridCard, PointerCursor, MouseCursor, Crosshair, CursorArrow, MouseFace, ReticleShape; presets/tones and geometry helpers | Scope | Public Starter decorative/labs families, not omitted from inventory. Generic carousel/list, accessible pointer aids and reusable geometry may qualify as opt-in; default palette/layout/animations and app/editor-specific controls do not. Retain app design ownership and present each optional fork as a separate decision, not falsely “covered.” |

## Recommended sequencing and evidence

1. Verify/publicly land Divider, LoadingSkeleton and portable date/time/month components; wire schedule through actual Starter-derived payload/medusa fixtures without importing either backend. The current DaySchedule export alone does not prove an organizer or dashboard can pick a day.
2. Fix DataTable parity in the existing owner and cover controlled sort/page without local sort/slice, out-of-range paging, selection across pages, narrow priority/details, error/loading, real header/caption semantics and SSR/hydration. Add typed form + semantic web adapters in a parallel lane.
3. Add the high-use shared content/controls (Image/Photo, Avatar, SearchBar, standard Pagination/FilterBar and a real LinkButton) before decorative families. Audit remaining public composites individually against real consumer demand.
4. Validate public subpath/type exports, packaged browser and native simulator scenarios, desktop/embedded capabilities and hardware evidence independently. A source inventory or same-name component is not platform acceptance. No app screens, routing, database/auth/business logic, native vendor wrappers or v1 release changes are implied.

### Form host coverage

The semantic UI export provides Form, Fieldset, Legend, Label, and FormSubmitButton. The browser uses standard submission and label semantics; native falls back to the app-owned submit callback and explicit accessibility labels. Shared typed field bindings are separate and remain open.

CircularProgress uses a themed web ring and visible value, Expo native indicators on iOS and Android, and a linear kit fallback elsewhere. Native runtime acceptance remains open.
