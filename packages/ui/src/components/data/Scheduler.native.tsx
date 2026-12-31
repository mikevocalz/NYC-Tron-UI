import {SchedulerEventDrag} from "./SchedulerEventDrag.native.tsx";
import {SchedulerBody,type SchedulerProps} from "./Scheduler.shared.tsx";
export {SCHEDULER_LOCAL_TIME_ZONE} from "./Scheduler.shared.tsx";
export type {SchedulerAvailability,SchedulerLabels,SchedulerProps,SchedulerSlotSelection,
  SchedulerBounds,SchedulerColumn,SchedulerColumnGeometry,SchedulerDay,SchedulerEvent,
  SchedulerEventPlacement,SchedulerEventRect,SchedulerResizeEdge,SchedulerResource,SchedulerView}
  from "./Scheduler.shared.tsx";

export function Scheduler(props:SchedulerProps){
  return <SchedulerBody {...props} Drag={SchedulerEventDrag}/>;
}
