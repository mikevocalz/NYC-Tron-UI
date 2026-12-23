import type { DayScheduleEntry } from "./day-schedule-model.ts";

export type SchedulerPresentation = "agenda" | "timeline";
export type SchedulerResizeEdge = "start" | "end";

/** A proposed event update. The host owns persistence and authorization. */
export type ScheduleChange = DayScheduleEntry;

export interface SchedulerResource {
  id: string;
  label: string;
  timeZone?: string;
  disabled?: boolean;
}

export interface SchedulerBounds {
  startMinute: number;
  endMinute: number;
}

function assertInterval(bounds: SchedulerBounds): void {
  if (!Number.isInteger(bounds.startMinute) || !Number.isInteger(bounds.endMinute) ||
      bounds.startMinute < 0 || bounds.endMinute > 1440 || bounds.endMinute <= bounds.startMinute) {
    throw new RangeError("Scheduler bounds must be an increasing interval within one civil day");
  }
}

export function snapScheduleMinute(minute: number, interval = 15): number {
  if (!Number.isFinite(minute) || !Number.isInteger(interval) || interval < 1 || interval > 1440) {
    throw new RangeError("A finite minute and a positive integer snap interval are required");
  }
  return Math.round(minute / interval) * interval;
}

/** Selects a presentation from the measured container, never the device name. */
export function resolveSchedulerPresentation(
  availableWidth: number,
  minimumTimelineWidth = 620,
): SchedulerPresentation {
  if (!Number.isFinite(availableWidth) || availableWidth < 0 ||
      !Number.isFinite(minimumTimelineWidth) || minimumTimelineWidth < 1) {
    throw new RangeError("Scheduler widths must be finite and non-negative");
  }
  return availableWidth >= minimumTimelineWidth ? "timeline" : "agenda";
}

/** Moves an event while preserving its duration and snapping its start time. */
export function proposeScheduleMove(
  event: DayScheduleEntry,
  deltaMinutes: number,
  targetResourceId: string,
  interval = 15,
  bounds: SchedulerBounds = { startMinute: 0, endMinute: 1440 },
): ScheduleChange {
  assertInterval(bounds);
  if (!Number.isFinite(deltaMinutes) || !targetResourceId.trim()) {
    throw new RangeError("A finite movement and resource ID are required");
  }
  const duration = event.endMinute - event.startMinute;
  if (!Number.isInteger(duration) || duration <= 0 || duration > bounds.endMinute - bounds.startMinute) {
    throw new RangeError("The event duration is outside the scheduler bounds");
  }
  const start = Math.min(
    bounds.endMinute - duration,
    Math.max(bounds.startMinute, snapScheduleMinute(event.startMinute + deltaMinutes, interval)),
  );
  return { ...event, resourceId: targetResourceId, startMinute: start, endMinute: start + duration };
}

/** Resizes one edge while preserving a configurable minimum duration. */
export function proposeScheduleResize(
  event: DayScheduleEntry,
  edge: SchedulerResizeEdge,
  deltaMinutes: number,
  interval = 15,
  minimumDuration = 15,
  bounds: SchedulerBounds = { startMinute: 0, endMinute: 1440 },
): ScheduleChange {
  assertInterval(bounds);
  if (!Number.isFinite(deltaMinutes) || !Number.isInteger(minimumDuration) || minimumDuration < 1) {
    throw new RangeError("A finite resize and positive minimum duration are required");
  }
  if (event.startMinute < bounds.startMinute || event.endMinute > bounds.endMinute ||
      event.endMinute <= event.startMinute || event.endMinute - event.startMinute < minimumDuration) {
    throw new RangeError("The event is outside the scheduler bounds");
  }
  if (edge === "start") {
    const start = Math.max(bounds.startMinute, Math.min(
      event.endMinute - minimumDuration,
      snapScheduleMinute(event.startMinute + deltaMinutes, interval),
    ));
    return { ...event, startMinute: start };
  }
  const end = Math.min(bounds.endMinute, Math.max(
    event.startMinute + minimumDuration,
    snapScheduleMinute(event.endMinute + deltaMinutes, interval),
  ));
  return { ...event, endMinute: end };
}

/** Returns the resource index for a horizontal drag delta. */
export function resourceIndexForDrag(
  initialIndex: number,
  deltaX: number,
  columnWidth: number,
  resourceCount: number,
): number {
  if (!Number.isInteger(initialIndex) || !Number.isFinite(deltaX) ||
      !Number.isFinite(columnWidth) || columnWidth <= 0 ||
      !Number.isInteger(resourceCount) || resourceCount < 1) {
    throw new RangeError("Invalid resource drag geometry");
  }
  return Math.max(0, Math.min(resourceCount - 1, initialIndex + Math.round(deltaX / columnWidth)));
}
