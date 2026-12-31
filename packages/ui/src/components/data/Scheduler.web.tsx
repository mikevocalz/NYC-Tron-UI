import {SchedulerEventDrag} from "./SchedulerEventDrag.web.tsx";
import {SchedulerBody,type SchedulerProps} from "./Scheduler.shared.tsx";
export {SCHEDULER_LOCAL_TIME_ZONE,formatSchedulerHour,formatSchedulerTime} from "./Scheduler.shared.tsx";
export type {SchedulerAvailability,SchedulerLabels,SchedulerProps,SchedulerSlotSelection,
  SchedulerBounds,SchedulerColumn,SchedulerColumnGeometry,SchedulerDay,SchedulerEvent,
  SchedulerEventPlacement,SchedulerEventRect,SchedulerResizeEdge,SchedulerResource,SchedulerView}
  from "./Scheduler.shared.tsx";

/**
 * Resource, day and week scheduler laid out from absolute instants in an
 * explicit time zone. The host owns state, booking and persistence.
 * Mouse, touch and pen drags use PanResponder; this build also serves QNX and Marathon.
 * Colours, radii and border widths come from the theme (a `TronThemeProvider`
 * or the app's theme CSS variables); `formatHour` and `formatTime` replace
 * the default 12-hour labels.
 */
export function Scheduler(props:SchedulerProps){
  return <SchedulerBody {...props} Drag={SchedulerEventDrag}/>;
}
