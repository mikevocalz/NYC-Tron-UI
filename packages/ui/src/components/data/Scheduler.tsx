import { useLayoutEffect, useRef, type ReactNode } from "react";
import { Pressable, ScrollView, Text, View, type LayoutChangeEvent } from "react-native";
import { createDragController, type DragController } from "../gestures/drag-controller.ts";
import { PanResponderDrag } from "../gestures/PanResponderDrag.tsx";
import type { DragPoint, DragTransport } from "../gestures/drag-transport.ts";
import { joinClasses } from "../styles.ts";
import { useLocalStore } from "../useLocalStore.ts";
import { DaySchedule } from "./DaySchedule.tsx";
import { DaySchedule } from "./DaySchedule.tsx";
import { dayScheduleModel } from "./day-schedule-model.ts";
import type { DayScheduleEntry } from "./day-schedule-model.ts";
import {
  proposeScheduleMove, proposeScheduleResize, resolveSchedulerPresentation,
  resourceIndexForDrag, type SchedulerPresentation, type SchedulerResource,
} from "./scheduler-model.ts";

export type { SchedulerPresentation, SchedulerResource } from "./scheduler-model.ts";

export interface SchedulerEvent extends DayScheduleEntry {
  /** Disable all interactions for this event (for example, a locked session). */
  disabled?: boolean;
  /** Per-event permission override. */
  movable?: boolean;
  /** Per-event permission override. */
  resizable?: boolean;
}

export interface SchedulerLabels {
  moveEvent?: (title: string) => string;
  resizeStart?: (title: string) => string;
  resizeEnd?: (title: string) => string;
}

export interface SchedulerProps {
  title: string;
  description?: string;
  /** Host-owned events for the selected civil day, expressed as resource-local minutes. */
  events: readonly SchedulerEvent[];
  resources: readonly SchedulerResource[];
  /** Explicit presentation wins; auto uses the measured scheduler container width. */
  presentation?: "auto" | SchedulerPresentation;
  /** Resource-local schedule window. @default 7–21 */
  startHour?: number;
  endHour?: number;
  /** Drag and resize snap interval in minutes. @default 15 */
  slotMinutes?: number;
  /** Minimum measured width before a timeline is selected. @default 620 */
  minimumTimelineWidth?: number;
  /** Width of each horizontally scrollable resource column. @default 240 */
  resourceColumnWidth?: number;
  /** Vertical pixels per minute. @default 1.25 */
  pixelsPerMinute?: number;
  /** Whether the host permits editing. Per-event movable/resizable flags still apply. */
  editable?: boolean;
  disabled?: boolean;
  /** Called once after an accepted drag/resize proposal. Host owns persistence and authorization. */
  onEventChange?: (event: SchedulerEvent) => void;
  onEventPress?: (event: SchedulerEvent) => void;
  /** Custom event content; the scheduler still owns geometry and interaction handles. */
  renderEvent?: (event: SchedulerEvent, preview: boolean) => ReactNode;
  /** Override the pointer transport for a platform-specific recognizer. */
  transport?: DragTransport;
  labels?: SchedulerLabels;
  className?: string;
  testID?: string;
}

type DragMode = "move" | "resize-start" | "resize-end";
interface ActiveDrag {
  event: SchedulerEvent;
  origin: DragPoint;
  resourceIndex: number;
  mode: DragMode;
}

interface SchedulerLocalState {
  width: number;
  activeId: string | null;
  preview: SchedulerEvent | null;
}

const DEFAULT_START_HOUR = 7;
const DEFAULT_END_HOUR = 21;
const DEFAULT_RESOURCE_WIDTH = 240;
const DEFAULT_PIXELS_PER_MINUTE = 1.25;
const formatMinute = (minute: number) => String(Math.floor(minute / 60)).padStart(2, "0") + ":" + String(minute % 60).padStart(2, "0");

function EventDragHandle({
  label, disabled, transport: Transport, onBegin, onMove, onRelease, onCancel, onActivate,
}: {
  label: string;
  disabled: boolean;
  transport: DragTransport;
  onBegin: (point: DragPoint) => void;
  onMove: (point: DragPoint, touches: number) => void;
  onRelease: (point: DragPoint) => void;
  onCancel: () => void;
  onActivate: () => void;
}) {
  return <Transport disabled={disabled} onBegin={onBegin} onMove={onMove} onRelease={onRelease} onCancel={onCancel}>
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint="Drag to change the schedule, or activate to make the keyboard-accessible adjustment."
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onActivate}
      style={{ minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" }}
      {...{ className: "rounded-control border border-border bg-surface-raised" }}>
      <View pointerEvents="none" style={{ width: 16, gap: 3 }}>
        {[0, 1, 2].map(i => <View key={i} style={{ height: 2 }} {...{ className: "bg-text-muted" }}/>)}
      </View>
    </Pressable>
  </Transport>;
}

/**
 * Responsive, controlled scheduler for resource-local day schedules.
 *
 * The host owns event state, booking, authorization and persistence. Dragging
 * previews locally and calls onEventChange once on release; cancellation never
 * commits. Narrow containers use the existing DaySchedule agenda, while wider
 * containers expose a horizontally scrollable resource timeline.
 */
export function Scheduler({
  title, description, events, resources, presentation = "auto",
  startHour = DEFAULT_START_HOUR, endHour = DEFAULT_END_HOUR,
  slotMinutes = 15, minimumTimelineWidth = 620,
  resourceColumnWidth = DEFAULT_RESOURCE_WIDTH,
  pixelsPerMinute = DEFAULT_PIXELS_PER_MINUTE,
  editable = false, disabled = false, onEventChange, onEventPress,
  renderEvent, transport: Transport = PanResponderDrag, labels, className, testID,
}: SchedulerProps) {
  if (!Number.isInteger(startHour) || !Number.isInteger(endHour) || startHour < 0 || endHour > 24 || endHour <= startHour) {
    throw new RangeError("Scheduler needs an increasing hour range within one day");
  }
  if (!Number.isInteger(slotMinutes) || slotMinutes < 1 || slotMinutes > 1440 ||
      !Number.isFinite(resourceColumnWidth) || resourceColumnWidth < 120 ||
      !Number.isFinite(pixelsPerMinute) || pixelsPerMinute <= 0 ||
      !Number.isFinite(minimumTimelineWidth) || minimumTimelineWidth < 1) {
    throw new RangeError("Scheduler geometry and snap interval are invalid");
  }

  const [state, store] = useLocalStore<SchedulerLocalState>(() => ({ width: 0, activeId: null, preview: null }));
  const latest = useRef({ events, resources, onEventChange, editable, disabled, slotMinutes, startHour, endHour, resourceColumnWidth, pixelsPerMinute });
  latest.current = { events, resources, onEventChange, editable, disabled, slotMinutes, startHour, endHour, resourceColumnWidth, pixelsPerMinute };
  const drag = useRef<ActiveDrag | null>(null);
  const controller = useRef<DragController | null>(null);

  if (!controller.current) {
    controller.current = createDragController({
      disabled: () => !latest.current.editable || latest.current.disabled || !latest.current.onEventChange,
      start: () => {
        const active = drag.current;
        if (active) store.set(previous => ({ ...previous, activeId: active.event.id, preview: active.event }));
      },
      move: point => {
        const active = drag.current;
        if (!active) return;
        const config = latest.current;
        const deltaMinutes = Math.round((point.y - active.origin.y) / config.pixelsPerMinute);
        const targetIndex = active.mode === "move" && active.event.movable !== false
          ? resourceIndexForDrag(active.resourceIndex, point.x - active.origin.x, config.resourceColumnWidth, config.resources.length)
          : active.resourceIndex;
        const target = config.resources[targetIndex] ?? config.resources[active.resourceIndex];
        if (!target || target.disabled) return;
        const bounds = { startMinute: config.startHour * 60, endMinute: config.endHour * 60 };
        let proposed: SchedulerEvent;
        if (active.mode === "resize-start") {
          proposed = { ...active.event, ...proposeScheduleResize(active.event, "start", deltaMinutes, config.slotMinutes, config.slotMinutes, bounds) };
        } else if (active.mode === "resize-end") {
          proposed = { ...active.event, ...proposeScheduleResize(active.event, "end", deltaMinutes, config.slotMinutes, config.slotMinutes, bounds) };
        } else {
          proposed = {
            ...active.event,
            ...proposeScheduleMove(active.event, deltaMinutes, target.id, config.slotMinutes, bounds),
            resourceLabel: target.label,
            timeZone: target.timeZone,
          };
        }
        store.set(previous => ({ ...previous, preview: proposed }));
      },
      commit: () => {
        const proposal = store.get().preview;
        if (proposal) latest.current.onEventChange?.(proposal);
        drag.current = null;
        store.set(previous => ({ ...previous, activeId: null, preview: null }));
      },
      cancel: () => {
        drag.current = null;
        store.set(previous => ({ ...previous, activeId: null, preview: null }));
      },
    });
  }

  const begin = (event: SchedulerEvent, mode: DragMode, point: DragPoint) => {
    if (!editable || disabled || event.disabled || !onEventChange) return;
    if (mode === "move" && event.movable === false) return;
    if (mode !== "move" && event.resizable === false) return;
    const index = resources.findIndex(resource => resource.id === event.resourceId);
    if (index < 0 || resources[index]?.disabled) return;
    drag.current = { event, origin: point, resourceIndex: index, mode };
    controller.current?.begin();
  };
  const move = (point: DragPoint, touches: number) => {
    if (touches === 1) controller.current?.move(point);
    else controller.current?.cancel();
  };
  const release = () => controller.current?.release();
  const cancel = () => controller.current?.cancel();
  const onLayout = (event: LayoutChangeEvent) => {
    const width = event.nativeEvent.layout.width;
    if (width !== store.get().width) store.set(previous => ({ ...previous, width }));
  };

  useLayoutEffect(() => () => controller.current?.cancel(), []);
  const resolvedPresentation = presentation === "auto"
    ? resolveSchedulerPresentation(state.width, minimumTimelineWidth)
    : presentation;
  const previewedEvents = events.map(event => state.preview?.id === event.id ? state.preview : event);
  const model = dayScheduleModel(previewedEvents);
  const windowStart = startHour * 60;
  const windowEnd = endHour * 60;
  const windowHeight = (windowEnd - windowStart) * pixelsPerMinute;
  const hours = Array.from({ length: endHour - startHour + 1 }, (_, index) => startHour + index);

  const keyboardAdjust = (event: SchedulerEvent, mode: DragMode) => {
    if (!onEventChange || disabled || !editable || event.disabled || event.startMinute < windowStart || event.endMinute > windowEnd) return;
    const bounds = { startMinute: windowStart, endMinute: windowEnd };
    if (mode === "resize-start" && event.resizable !== false) {
      onEventChange({ ...event, ...proposeScheduleResize(event, "start", -slotMinutes, slotMinutes, slotMinutes, bounds) });
    } else if (mode === "resize-end" && event.resizable !== false) {
      onEventChange({ ...event, ...proposeScheduleResize(event, "end", slotMinutes, slotMinutes, slotMinutes, bounds) });
    } else if (mode === "move" && event.movable !== false) {
      onEventChange({ ...event, ...proposeScheduleMove(event, slotMinutes, event.resourceId, slotMinutes, bounds) });
    }
  };

  return <View onLayout={onLayout} testID={testID} {...{ className: joinClasses("w-full min-w-0 gap-3", className) }}>
    <View {...{ className: "flex-row flex-wrap items-start justify-between gap-3" }}>
      <View style={{ flexGrow: 1, flexShrink: 1, minWidth: 0 }}>
        <Text role="heading" {...{ className: "text-lg font-semibold text-text" }}>{title}</Text>
        {description ? <Text {...{ className: "text-sm text-text-muted" }}>{description}</Text> : null}
      </View>
      <Text accessibilityLiveRegion="polite" role="status" {...{ className: "text-xs text-text-muted" }}>
        {resolvedPresentation === "agenda" ? "Agenda view" : "Timeline view"}
      </Text>
    </View>

    {resolvedPresentation === "agenda" ? (editable && onEventChange ? <View {...{ className: "gap-3" }}>
      {model.resources.map(resource => <View key={resource.id} {...{ className: "gap-2" }}>
        <Text role="heading" {...{ className: "font-semibold text-text" }}>{resource.label}</Text>
        {resource.entries.map(placed => {
          const event = previewedEvents.find(item => item.id === placed.id);
          if (!event) return null;
          const canEdit = editable && !disabled && !event.disabled && !!onEventChange &&
            event.startMinute >= windowStart && event.endMinute <= windowEnd;
          const active = state.activeId === event.id;
          return <View key={event.id} {...{ className: joinClasses("gap-2 rounded-card border border-border bg-surface-raised p-2", active && "opacity-80") }}>
            <View {...{ className: "flex-row items-center gap-2" }}>
              {canEdit && event.movable !== false ? <EventDragHandle label={labels?.moveEvent?.(event.title) ?? `Move ${event.title}`} disabled={!canEdit} transport={Transport}
                onBegin={point => begin(event, "move", point)} onMove={move} onRelease={release} onCancel={cancel}
                onActivate={() => keyboardAdjust(event, "move")}/> : null}
              <Pressable accessibilityRole="button" accessibilityLabel={event.title}
                accessibilityState={{ disabled: !onEventPress }} disabled={!onEventPress}
                onPress={() => onEventPress?.(event)} style={{ flex: 1, minWidth: 0, minHeight: 44, justifyContent: "center" }}>
                <Text {...{ className: "font-semibold text-text" }}>{event.title}</Text>
                <Text {...{ className: "text-sm text-text-muted" }}>{formatMinute(event.startMinute)}–{formatMinute(event.endMinute)}</Text>
                {event.status ? <Text {...{ className: "text-sm text-text-muted" }}>{event.status}</Text> : null}
              </Pressable>
            </View>
            {canEdit && event.resizable !== false ? <View {...{ className: "flex-row flex-wrap gap-2" }}>
              <EventDragHandle label={labels?.resizeStart?.(event.title) ?? `Resize start of ${event.title}`} disabled={!canEdit} transport={Transport}
                onBegin={point => begin(event, "resize-start", point)} onMove={move} onRelease={release} onCancel={cancel}
                onActivate={() => keyboardAdjust(event, "resize-start")}/>
              <EventDragHandle label={labels?.resizeEnd?.(event.title) ?? `Resize end of ${event.title}`} disabled={!canEdit} transport={Transport}
                onBegin={point => begin(event, "resize-end", point)} onMove={move} onRelease={release} onCancel={cancel}
                onActivate={() => keyboardAdjust(event, "resize-end")}/>
            </View> : null}
          </View>;
        })}
      </View>)}
    </View> : <DaySchedule
      title={title}
      description={description}
      entries={previewedEvents}
      presentation="agenda"
      className="border-0 p-0"
    />) : <ScrollView style={{ maxHeight: 680, maxWidth: "100%" }} nestedScrollEnabled>
      <ScrollView horizontal nestedScrollEnabled keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: "row", minHeight: windowHeight + 52 }}>
          <View style={{ width: 64, height: windowHeight + 52 }}>
            <View style={{ height: 52 }}/>
            {hours.map(hour => <View key={hour} style={{ position: "absolute", top: 52 + (hour * 60 - windowStart) * pixelsPerMinute, height: 24, justifyContent: "flex-start" }}>
              <Text {...{ className: "text-xs text-text-muted" }}>{String(hour).padStart(2, "0")}:00</Text>
            </View>)}
          </View>
          {resources.map(resource => {
            const group = model.resources.find(item => item.id === resource.id);
            return <View key={resource.id} style={{ width: resourceColumnWidth, height: windowHeight + 52 }}>
              <View style={{ height: 52, justifyContent: "center" }} {...{ className: "border-b border-border px-2" }}>
                <Text numberOfLines={1} role="heading" {...{ className: "font-semibold text-text" }}>{resource.label}</Text>
                {resource.timeZone ? <Text numberOfLines={1} {...{ className: "text-xs text-text-muted" }}>{resource.timeZone}</Text> : null}
              </View>
              <View style={{ height: windowHeight }} {...{ className: "relative border-s border-border" }}>
                {hours.slice(0, -1).map(hour => <View key={hour} pointerEvents="none" style={{ position: "absolute", top: (hour * 60 - windowStart) * pixelsPerMinute, width: "100%", borderTopWidth: 1 }} {...{ className: "border-border" }}/>)}
                {group?.entries.map(placed => {
                  const event = previewedEvents.find(item => item.id === placed.id);
                  if (!event || event.endMinute <= windowStart || event.startMinute >= windowEnd) return null;
                  const visibleStart = Math.max(windowStart, event.startMinute);
                  const visibleEnd = Math.min(windowEnd, event.endMinute);
                  const top = (visibleStart - windowStart) * pixelsPerMinute;
                  const height = Math.max(44, (visibleEnd - visibleStart) * pixelsPerMinute);
                  const canEdit = editable && !disabled && !event.disabled && !!onEventChange && event.startMinute >= windowStart && event.endMinute <= windowEnd;
                  const moving = canEdit && event.movable !== false;
                  const resizing = canEdit && event.resizable !== false;
                  const active = state.activeId === event.id;
                  return <View key={event.id} style={{
                    position: "absolute", top, height, start: `${placed.lane * 100 / placed.laneCount}%`,
                    width: `${100 / placed.laneCount}%`, minWidth: 0, zIndex: active ? 5 : 1,
                  }} {...{ className: joinClasses("px-1", active && "opacity-80") }}>
                    <View style={{ flex: 1, minWidth: 0 }} {...{ className: "overflow-hidden rounded-control border border-border bg-surface-raised p-1" }}>
                      {resizing ? <EventDragHandle label={labels?.resizeStart?.(event.title) ?? `Resize start of ${event.title}`} disabled={!resizing} transport={Transport}
                        onBegin={point => begin(event, "resize-start", point)} onMove={move} onRelease={release} onCancel={cancel}
                        onActivate={() => keyboardAdjust(event, "resize-start")}/> : null}
                      <View {...{ className: "flex-row items-start gap-1" }}>
                        {moving ? <EventDragHandle label={labels?.moveEvent?.(event.title) ?? `Move ${event.title}`} disabled={!moving} transport={Transport}
                          onBegin={point => begin(event, "move", point)} onMove={move} onRelease={release} onCancel={cancel}
                          onActivate={() => keyboardAdjust(event, "move")}/> : null}
                        <Pressable accessibilityRole="button" accessibilityLabel={event.title}
                          accessibilityState={{ disabled: !onEventPress }}
                          disabled={!onEventPress}
                          onPress={() => onEventPress?.(event)}
                          style={{ flex: 1, minWidth: 0, minHeight: 44, justifyContent: "center" }}
                          {...{ className: "gap-1" }}>
                          {renderEvent ? renderEvent(event, active) : <>
                            <Text numberOfLines={2} {...{ className: "text-xs font-semibold text-text" }}>{event.title}</Text>
                            <Text numberOfLines={1} {...{ className: "text-xs text-text-muted" }}>{formatMinute(event.startMinute)}–{formatMinute(event.endMinute)}</Text>
                            {event.status ? <Text numberOfLines={1} {...{ className: "text-xs text-text-muted" }}>{event.status}</Text> : null}
                          </>}
                        </Pressable>
                      </View>
                      {resizing ? <EventDragHandle label={labels?.resizeEnd?.(event.title) ?? `Resize end of ${event.title}`} disabled={!resizing} transport={Transport}
                        onBegin={point => begin(event, "resize-end", point)} onMove={move} onRelease={release} onCancel={cancel}
                        onActivate={() => keyboardAdjust(event, "resize-end")}/> : null}
                    </View>
                  </View>;
                })}
              </View>
            </View>;
          })}
        </View>
      </ScrollView>
    </ScrollView>}
  </View>;
}
